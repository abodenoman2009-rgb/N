import { ArrowRight, Code2, Eye, Layers } from 'lucide-react';
import { UI_COPY, type Lang } from '../data/i18n';
import type { PlatformId, ProjectLayer, ProjectMetrics } from '../utils/projectMetrics';
import { formatByteSize } from '../utils/projectMetrics';

interface OverviewViewProps {
  lang: Lang;
  metrics: ProjectMetrics;
  onNavigateCode: (layer?: ProjectLayer, filePath?: string, platform?: PlatformId | 'all') => void;
  onNavigatePreview: () => void;
}

const ARCH_LAYERS: Array<{
  layer: Exclude<ProjectLayer, 'all'>;
  titleEn: string;
  titleAr: string;
  filesEn: string;
  filesAr: string;
  targetFile: string;
  platform: PlatformId | 'all';
}> = [
  {
    layer: 'network',
    titleEn: 'Android Networking & Security Layer',
    titleAr: 'طبقة الشبكات والأمان (Android)',
    filesEn: 'NetworkSourceManager, HotspotController, TetheringCapabilityChecker, QRCodeGenerator, SecurePasswordGenerator',
    filesAr: 'إدارة المصادر ونقطة الاتصال وفحص التوافق وQR وكلمات المرور الآمنة',
    targetFile: 'android:app/src/main/java/com/netbridge/network/NetworkSourceManager.kt',
    platform: 'android',
  },
  {
    layer: 'ui',
    titleEn: 'Android Compose & iOS SwiftUI Views',
    titleAr: 'واجهات Compose (Android) وSwiftUI (iOS)',
    filesEn: 'Dashboard, Sources, Devices, Stats, Settings, Hotspot & QR (Dark Navy + Arabic RTL)',
    filesAr: 'الرئيسية والمصادر والأجهزة والإحصائيات والإعدادات وQR (أزرق داكن + RTL)',
    targetFile: 'ios:NetBridge/Views/PersonalHotspotGuideView.swift',
    platform: 'all',
  },
  {
    layer: 'service',
    titleEn: 'iOS Network.framework & Core Services',
    titleAr: 'خدمات iOS الأساسية وAndroid Foreground Service',
    filesEn: 'NetworkMonitor, StatisticsManager, DeviceRegistry, ConnectionHistoryManager, LocalizationManager, ClientCompanionProtocol',
    filesAr: 'مراقبة NWPathMonitor والإحصائيات وسجل الأجهزة والتعريب وبروتوكول العميل',
    targetFile: 'ios:NetBridge/Services/NetworkMonitor.swift',
    platform: 'all',
  },
  {
    layer: 'data',
    titleEn: 'Persistence (Room Database & SwiftData)',
    titleAr: 'التخزين المحلي (Room وSwiftData)',
    filesEn: 'NetBridgeDatabase, Entities/DAOs, DataStore, RegisteredDevice & ConnectionHistoryRecord',
    filesAr: 'قاعدة Room على Android وسجل SwiftData على iOS',
    targetFile: 'android:app/src/main/java/com/netbridge/data/local/NetBridgeDatabase.kt',
    platform: 'android',
  },
];

const PLATFORM_COMPARISON = [
  {
    featureEn: 'Source A: Mobile Data Sharing',
    featureAr: 'المصدر أ: مشاركة بيانات الجوال',
    androidEn: 'Real LocalOnlyHotspot + Settings handoff (TETHER_PRIVILEGED)',
    androidAr: 'نقطة محلية + تحويل لإعدادات Android',
    iosEn: 'NWPathMonitor + Personal Hotspot Settings handoff',
    iosAr: 'مراقبة المسار + فتح إعدادات iOS الرسمية',
  },
  {
    featureEn: 'Source B: Wi-Fi-to-Wi-Fi Repeating',
    featureAr: 'المصدر ب: إعادة بث شبكة Wi-Fi',
    androidEn: 'Checked via isStaApConcurrencySupported() (API 30+)',
    androidAr: 'فحص دعم STA+AP برمجياً على API 30+',
    iosEn: 'Blocked by iOS — recommends travel router',
    iosAr: 'غير مدعوم على iOS — يُوصى براوتر خارجي',
  },
  {
    featureEn: 'Connected Client List',
    featureAr: 'قائمة الأجهزة المتصلة',
    androidEn: 'Guarded /proc/net/arp (SELinux-blocked API 29+)',
    androidAr: 'قراءة ARP عند السماح (مقيد API 29+)',
    iosEn: 'Not exposed by iOS — manual SwiftData registry',
    iosAr: 'غير متاح على iOS — سجل SwiftData يدوي',
  },
  {
    featureEn: 'Traffic & Analytics',
    featureAr: 'القياسات والإحصائيات',
    androidEn: 'Device-wide TrafficStats deltas + Room history',
    androidAr: 'بيانات TrafficStats على مستوى الجهاز + Room',
    iosEn: 'App-level NWPathMonitor timeline + Swift Charts',
    iosAr: 'مخطط استقرار المسار عبر Swift Charts',
  },
  {
    featureEn: 'Standards-Compliant Wi-Fi QR',
    featureAr: 'مشاركة رمز QR القياسي',
    androidEn: 'WPA2 / WPA3 / Open + SecureRandom generator',
    androidAr: 'WPA2 / WPA3 / Open مع توليد SecureRandom',
    iosEn: 'CoreImage CIQRCodeGenerator + SecRandomCopyBytes',
    iosAr: 'CoreImage QR من مدخلات المستخدم فقط',
  },
];

export function OverviewView({
  lang,
  metrics,
  onNavigateCode,
  onNavigatePreview,
}: OverviewViewProps) {
  const t = UI_COPY[lang];

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-5 border-b border-slate-200 pb-8 dark:border-slate-800 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
            Android (Kotlin · Compose · Room) · iOS (SwiftUI · SwiftData · Network.framework)
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 [text-wrap:balance] sm:text-4xl">
            {lang === 'ar' ? 'منصة NetBridge لمشاركة الإنترنت (Android وiOS)' : 'NetBridge Android & iOS Suite'}
          </h1>
          <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300">
            {lang === 'ar'
              ? 'مشروعان إنتاجيان كاملان (Android Studio وXcode) لمشاركة الإنترنت بأعلى التوافق الرسمي مع دعم المصدرين (بيانات الجوال / Wi-Fi حالي) وتوليد رموز QR القياسية واللغة العربية RTL بدون أي محاكاة أو ادعاءات غير مدعومة.'
              : 'Two complete production-oriented native projects (Android Studio & Xcode) implementing Mobile Data and Existing Wi-Fi source inspection, honest STA+AP / iOS repeater boundaries, real Network/TrafficStats monitoring, scannable Wi-Fi QR sharing, and full Arabic/English RTL.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigateCode('all', undefined, 'all')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 dark:bg-slate-100 dark:text-slate-950 dark:hover:bg-slate-200"
          >
            <Code2 className="h-4 w-4" aria-hidden="true" />
            <span>{t.openCode}</span>
          </button>
          <button
            type="button"
            onClick={onNavigatePreview}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            <span>{lang === 'ar' ? 'معاينة Android / iOS وQR' : 'Preview & Wi-Fi QR'}</span>
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-amber-300/70 bg-amber-50/70 px-5 py-4 dark:border-amber-700/50 dark:bg-amber-950/30">
        <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">
          {t.honestBannerTitle}
        </p>
        <p className="mt-1 text-sm leading-relaxed text-amber-800 dark:text-amber-300/90">
          {t.honestBannerBody}
        </p>
      </section>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.metricFiles}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
            {metrics.totalFiles}
          </p>
          <p dir="ltr" className="mt-1 inline-block text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {metrics.androidFiles} Android · {metrics.iosFiles} iOS · {formatByteSize(metrics.totalBytes)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{t.metricKotlin}</p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
            {metrics.kotlinLines.toLocaleString()}
          </p>
          <p dir="ltr" className="mt-1 inline-block text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {metrics.kotlinFiles} .kt files · SDK 24–35
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {lang === 'ar' ? 'أسطر Swift (iOS)' : 'Swift Lines (iOS)'}
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
            {metrics.swiftLines.toLocaleString()}
          </p>
          <p dir="ltr" className="mt-1 inline-block text-xs text-slate-500 tabular-nums dark:text-slate-400">
            {metrics.swiftFiles} .swift files · iOS 17+
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {lang === 'ar' ? 'الاختبارات' : 'Test Suites'}
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-slate-100">
            {metrics.testFiles}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            JUnit · AndroidX · XCTest
          </p>
        </div>
      </section>

      {/* Architecture Layers */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
          <Layers className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />
          <span>{t.layersHeading}</span>
        </h2>

        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {ARCH_LAYERS.map((item) => (
            <button
              key={item.layer}
              type="button"
              onClick={() => onNavigateCode(item.layer, item.targetFile, item.platform)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-start transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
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
                <span dir="ltr" className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  {metrics.layerCounts[item.layer]} files
                </span>
                <ArrowRight className={`h-4 w-4 text-slate-400 ${lang === 'ar' ? 'rotate-180' : ''}`} aria-hidden="true" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Android vs iOS Honest Comparison */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          {lang === 'ar' ? 'مقارنة الدعم الرسمي بين Android وiOS' : 'Official Android vs. iOS Platform Capabilities'}
        </h2>
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[680px] border-collapse text-start text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                <th className="px-4 py-3 text-start">{t.colFeature}</th>
                <th className="px-4 py-3 text-start">Android (Kotlin)</th>
                <th className="px-4 py-3 text-start">iOS (SwiftUI)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {PLATFORM_COMPARISON.map((row) => (
                <tr key={row.featureEn} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                    {lang === 'ar' ? row.featureAr : row.featureEn}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    {lang === 'ar' ? row.androidAr : row.androidEn}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                    {lang === 'ar' ? row.iosAr : row.iosEn}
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
