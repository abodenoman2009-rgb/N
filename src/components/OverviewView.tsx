import { ArrowRight, Code2, Eye, Layers } from 'lucide-react';
import { ANDROID_PERMISSIONS } from '../data/compatibilityData';
import { UI_COPY, type Lang } from '../data/i18n';
import type { ProjectLayer, ProjectMetrics } from '../utils/projectMetrics';
import { formatByteSize } from '../utils/projectMetrics';

interface OverviewViewProps {
  lang: Lang;
  metrics: ProjectMetrics;
  onNavigateCode: (layer?: ProjectLayer, filePath?: string) => void;
  onNavigatePreview: () => void;
}

const ARCH_LAYERS: Array<{
  layer: Exclude<ProjectLayer, 'all'>;
  titleEn: string;
  titleAr: string;
  filesEn: string;
  filesAr: string;
  targetFile: string;
}> = [
  {
    layer: 'ui',
    titleEn: 'UI Layer (Jetpack Compose Material 3)',
    titleAr: 'طبقة الواجهة (Jetpack Compose Material 3)',
    filesEn: 'DashboardScreen, DevicesScreen, NetworkSettingsScreen, Theme & MainViewModel',
    filesAr: 'لوحة التحكم والأجهزة والإعدادات والمظهر وMainViewModel',
    targetFile: 'app/src/main/java/com/netbridge/ui/screens/DashboardScreen.kt',
  },
  {
    layer: 'domain',
    titleEn: 'Domain Layer (Pure Kotlin Contracts)',
    titleAr: 'طبقة النطاق (نماذج وعقود Kotlin نقية)',
    filesEn: 'HotspotState, ConnectedDevice, TrafficSnapshot, NetworkConfigValidator',
    filesAr: 'نماذج الحالة والأجهزة والسرعة ومدقق IEEE 802.11',
    targetFile: 'app/src/main/java/com/netbridge/domain/model/HotspotModels.kt',
  },
  {
    layer: 'data',
    titleEn: 'Data Layer (Room Database & DataStore)',
    titleAr: 'طبقة البيانات (Room Database وDataStore)',
    filesEn: 'NetBridgeDatabase, Entities/DAOs, PreferencesDataStore & Repositories',
    filesAr: 'كيانات وDAOs قاعدة Room وحفظ التفضيلات والمستودعات',
    targetFile: 'app/src/main/java/com/netbridge/data/local/NetBridgeDatabase.kt',
  },
  {
    layer: 'network',
    titleEn: 'Network Layer (Real Android Connectivity APIs)',
    titleAr: 'طبقة الشبكات (واجهات Android الرسمية الحقيقية)',
    filesEn: 'HotspotController, DeviceDiscoveryService, NetworkMonitorService, SpeedMonitor',
    filesAr: 'التحكم بنقطة الاتصال واكتشاف الأجهزة ومراقبة الاتصال والسرعة',
    targetFile: 'app/src/main/java/com/netbridge/network/HotspotController.kt',
  },
  {
    layer: 'service',
    titleEn: 'Service & DI Layer (Foreground Lifecycle)',
    titleAr: 'طبقة الخدمة وحقن الاعتماديات',
    filesEn: 'HotspotForegroundService, PermissionManager, AppContainer, NetBridgeApp',
    filesAr: 'الخدمة الأمامية وإدارة الأذونات وحاوية الاعتماديات',
    targetFile: 'app/src/main/java/com/netbridge/service/HotspotForegroundService.kt',
  },
];

const CAPABILITY_MATRIX = [
  {
    featureEn: 'Local Wi-Fi Hotspot (LAN)',
    featureAr: 'نقطة اتصال Wi-Fi محلية',
    api: 'WifiManager.startLocalOnlyHotspot()',
    tierEn: 'Public SDK (API 26+)',
    tierAr: 'SDK عامة (API 26+)',
    supported: true,
    strategyEn: 'Real activation with Foreground Service & OS credentials',
    strategyAr: 'تشغيل فعلي مع خدمة أمامية وبيانات شبكة من النظام',
  },
  {
    featureEn: 'Full Cellular Internet Tethering',
    featureAr: 'مشاركة إنترنت الشريحة الكامل',
    api: 'TetheringManager.startTethering()',
    tierEn: 'TETHER_PRIVILEGED',
    tierAr: 'إذن نظام موقّع',
    supported: false,
    strategyEn: 'Handoff to official ACTION_TETHER_SETTINGS Intent',
    strategyAr: 'تحويل مباشر لإعدادات نقطة اتصال النظام الرسمية',
  },
  {
    featureEn: 'Real Speed & Session Usage',
    featureAr: 'السرعة الفعلية واستهلاك الجلسة',
    api: 'android.net.TrafficStats',
    tierEn: 'Public SDK (API 24+)',
    tierAr: 'SDK عامة (API 24+)',
    supported: true,
    strategyEn: '1-second RX/TX byte deltas saved to Room database',
    strategyAr: 'قياس فعلي كل ثانية مع الحفظ في قاعدة Room',
  },
  {
    featureEn: 'Upstream Monitoring & Recovery',
    featureAr: 'مراقبة الاتصال والاستعادة التلقائية',
    api: 'ConnectivityManager.NetworkCallback',
    tierEn: 'Public SDK (API 24+)',
    tierAr: 'SDK عامة (API 24+)',
    supported: true,
    strategyEn: 'Tracks validated internet state and reconnection events',
    strategyAr: 'يتتبع التحقق من الإنترنت وحالات إعادة الاتصال',
  },
  {
    featureEn: 'Client IP / MAC Discovery',
    featureAr: 'اكتشاف عناوين IP / MAC للأجهزة',
    api: '/proc/net/arp · TetheringEventCallback',
    tierEn: 'Restricted on API 29+',
    tierAr: 'مقيد على API 29+',
    supported: false,
    strategyEn: 'Reads ARP when permitted; honest empty state on Android 10+',
    strategyAr: 'يقرأ الجدول عند السماح ويعرض حالة فارغة صادقة على Android 10+',
  },
  {
    featureEn: 'Per-Device Usage & Blocking',
    featureAr: 'استهلاك كل جهاز وحظره',
    api: 'iptables / nftables / eBPF',
    tierEn: 'Root / OEM Firmware',
    tierAr: 'Root / نظام مصنّع',
    supported: false,
    strategyEn: 'Displays "Not measurable" — never guesses client bytes',
    strategyAr: 'يعرض «غير قابل للقياس» بدون أي أرقام تخمينية',
  },
];

export function OverviewView({
  lang,
  metrics,
  onNavigateCode,
  onNavigatePreview,
}: OverviewViewProps) {
  const t = UI_COPY[lang];
  const publicCount = ANDROID_PERMISSIONS.filter((p) => p.tier === 'public').length;

  return (
    <div className="space-y-8">
      {/* Intro block */}
      <section className="flex flex-col gap-5 border-b border-slate-200 pb-8 dark:border-slate-800 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
            com.netbridge · AGP 8.7.2 · Kotlin 2.0.21 · Room 2.6.1
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 [text-wrap:balance] sm:text-4xl">
            {t.overviewTitle}
          </h1>
          <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300">
            {t.overviewSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigateCode('all')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 whitespace-nowrap shrink-0 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-slate-200"
          >
            <Code2 className="h-4 w-4" aria-hidden="true" />
            <span>{t.openCode}</span>
          </button>
          <button
            type="button"
            onClick={onNavigatePreview}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            <span>{t.openPreview}</span>
          </button>
        </div>
      </section>

      {/* Honest Hardware Boundary Notice */}
      <section className="rounded-xl border border-amber-300/70 bg-amber-50/70 px-5 py-4 dark:border-amber-700/50 dark:bg-amber-950/30">
        <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
          {t.honestBannerTitle}
        </p>
        <p className="mt-1 text-sm leading-relaxed text-amber-800 dark:text-amber-300/90">
          {t.honestBannerBody}
        </p>
      </section>

      {/* KPI Strip (Single elevation, hairline borders, tabular numerals) */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.metricFiles}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
            {metrics.totalFiles}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {formatByteSize(metrics.totalBytes)} · {metrics.testFiles} test files
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.metricKotlin}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
            {metrics.kotlinLines.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {metrics.kotlinFiles} .kt · {metrics.xmlFiles} .xml
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.metricSdk}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
            24–35
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Android 7.0 – Android 15
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.metricPublicApis}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
            {publicCount}/{ANDROID_PERMISSIONS.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            EN + AR · RTL Ready
          </p>
        </div>
      </section>

      {/* Clean Architecture Layers */}
      <section className="space-y-4">
        <div className="flex flex-col gap-1">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
            <Layers className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
            <span>{t.layersHeading}</span>
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">{t.layersDesc}</p>
        </div>

        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {ARCH_LAYERS.map((item) => (
            <button
              key={item.layer}
              type="button"
              onClick={() => onNavigateCode(item.layer, item.targetFile)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-start transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-sky-600 dark:hover:bg-slate-800/60"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {lang === 'ar' ? item.titleAr : item.titleEn}
                </p>
                <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                  {lang === 'ar' ? item.filesAr : item.filesEn}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  {metrics.layerCounts[item.layer]} {lang === 'ar' ? 'ملفات' : 'files'}
                </span>
                <ArrowRight
                  className={`h-4 w-4 text-slate-400 ${lang === 'ar' ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Capability Truth Table */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          {t.capabilityHeading}
        </h2>
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[680px] border-collapse text-start text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-4 py-3 text-start">{t.colFeature}</th>
                <th className="px-4 py-3 text-start">{t.colMechanism}</th>
                <th className="px-4 py-3 text-start">{t.colTier}</th>
                <th className="px-4 py-3 text-start">{t.colStrategy}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {CAPABILITY_MATRIX.map((row) => (
                <tr key={row.api} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                    {lang === 'ar' ? row.featureAr : row.featureEn}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                    {row.api}
                  </td>
                  <td
                    className={`px-4 py-3 text-xs font-medium whitespace-nowrap ${
                      row.supported
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {lang === 'ar' ? row.tierAr : row.tierEn}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    {lang === 'ar' ? row.strategyAr : row.strategyEn}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
