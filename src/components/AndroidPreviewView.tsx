import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Activity, Download, Eye, EyeOff, KeyRound, Laptop, Radio, Settings, Smartphone, Users, Wifi } from 'lucide-react';
import { UI_COPY, type Lang } from '../data/i18n';
import {
  buildWifiQrPayload,
  generateSecurePassphrase,
  validateSsid,
  validateWpa2Passphrase,
} from '../utils/projectMetrics';

interface AndroidPreviewViewProps {
  lang: Lang;
  isDark: boolean;
}

type PreviewPlatform = 'android' | 'ios';
type PreviewScreen = 'dashboard' | 'sources' | 'devices' | 'stats' | 'settings';
type SourceChoice = 'mobile' | 'wifi';
type GuideTarget = 'android' | 'iphone' | 'windows' | 'mac';

export function AndroidPreviewView({ lang, isDark }: AndroidPreviewViewProps) {
  const t = UI_COPY[lang];
  const [platform, setPlatform] = useState<PreviewPlatform>('ios');
  const [screen, setScreen] = useState<PreviewScreen>('dashboard');
  const [deviceSize, setDeviceSize] = useState<'phone' | 'tablet'>('phone');
  const [selectedSource, setSelectedSource] = useState<SourceChoice>('mobile');
  const [guideTarget, setGuideTarget] = useState<GuideTarget>('android');
  const [ssid, setSsid] = useState('NetBridge-iPhone');
  const [passphrase, setPassphrase] = useState('Bridge#2026!');
  const [security, setSecurity] = useState<'WPA' | 'SAE' | 'nopass'>('WPA');
  const [showPass, setShowPass] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  const ssidResult = useMemo(() => validateSsid(ssid), [ssid]);
  const passResult = useMemo(
    () => (security === 'nopass' ? { valid: true, code: 'ok' as const } : validateWpa2Passphrase(passphrase)),
    [passphrase, security]
  );
  const qrPayload = useMemo(
    () => (ssidResult.valid && passResult.valid ? buildWifiQrPayload(ssid, passphrase, security) : null),
    [ssid, passphrase, security, ssidResult.valid, passResult.valid]
  );

  useEffect(() => {
    let active = true;
    if (!qrPayload) {
      setQrDataUrl(null);
      return;
    }
    QRCode.toDataURL(qrPayload, {
      width: 220,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [qrPayload]);

  const handleGeneratePassword = () => {
    setPassphrase(generateSecurePassphrase(16, true));
    setSecurity((prev) => (prev === 'nopass' ? 'WPA' : prev));
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `NetBridge-QR-${ssid.trim().replace(/\s+/g, '_') || 'network'}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const clientGuides: Record<GuideTarget, { labelEn: string; labelAr: string; tipEn: string; tipAr: string }> = {
    android: {
      labelEn: 'Android',
      labelAr: 'Android',
      tipEn: 'Scan QR in Android Wi-Fi settings. Enable Maximize Compatibility (2.4 GHz) if hidden.',
      tipAr: 'امسح QR من إعدادات Wi-Fi في Android، وفعّل زيادة التوافق (2.4 GHz) عند عدم ظهور الشبكة.',
    },
    iphone: {
      labelEn: 'iPhone',
      labelAr: 'iPhone',
      tipEn: 'Instant Hotspot with same Apple ID, or point Camera app at the QR code.',
      tipAr: 'اتصال فوري لنفس Apple ID، أو وجّه الكاميرا نحو رمز QR للانضمام مباشرة.',
    },
    windows: {
      labelEn: 'Windows',
      labelAr: 'Windows',
      tipEn: 'Select iPhone SSID in taskbar Wi-Fi tray, or connect via USB cable with Apple Devices.',
      tipAr: 'اختر اسم iPhone من شريط مهام Wi-Fi في Windows، أو استخدم كابل USB لمزيد من الثبات.',
    },
    mac: {
      labelEn: 'Mac',
      labelAr: 'Mac',
      tipEn: 'Click macOS menu bar Wi-Fi icon and pick your iPhone under Personal Hotspot.',
      tipAr: 'اضغط على أيقونة Wi-Fi في macOS واختر جهاز iPhone من قسم Personal Hotspot.',
    },
  };

  const copy = lang === 'ar'
    ? {
        idle: platform === 'ios' ? 'متاح عبر NWPathMonitor (جهاز فعلي)' : 'متوقف · يتطلب هاتف Android فعلي',
        start: platform === 'ios' ? 'إعداد نقطة الاتصال وQR' : 'تشغيل نقطة الاتصال المحلية',
        sourceA: 'المصدر أ: بيانات الجوال (4G / 5G)',
        sourceB: 'المصدر ب: شبكة Wi-Fi حالية',
        sourceANote: platform === 'ios'
          ? 'يتم تفعيل المشاركة من إعدادات iOS (السماح للآخرين بالانضمام) وقد تتطلب دعم شركة الاتصالات.'
          : 'مشاركة بيانات الشريحة الكاملة تتم عبر إعدادات Android بسبب قيد TETHER_PRIVILEGED.',
        sourceBNote: platform === 'ios'
          ? 'غير مدعوم على iOS: لا يمكن لتطبيقات App Store إعادة بث شبكة Wi-Fi كنقطة اتصال. استخدم جهاز توجيه سفر خارجي.'
          : 'يتطلب دعم العتاد لتشغيل STA+AP معاً (API 30+). إن لم يدعمه الهاتف، استخدم بيانات الجوال أو راوتر سفر خارجي.',
        emptyDevices: platform === 'ios' ? 'سجل الأجهزة اليدوي (SwiftData)' : 'لم يتم اكتشاف أجهزة',
        emptyDevicesBody: platform === 'ios'
          ? 'لا يتيح iOS قائمة الأجهزة المتصلة بنقطة الاتصال الشخصية أو الحظر أو تحديد السرعة.'
          : 'يقيد SELinux في Android 10+ قراءة /proc/net/arp للتطبيقات العادية.',
        statsTitle: platform === 'ios' ? 'حركة الواجهة (en0 / pdp_ip0)' : 'إحصائيات TrafficStats',
        statsNote: platform === 'ios'
          ? 'يفرّق التطبيق بين عدادات الواجهة/التطبيق ولا يعرض استهلاك عملاء نقطة الاتصال المخفي.'
          : 'يعرض قراءات الجهاز الكلية من TrafficStats بدون اختلاق استهلاك لكل عميل.',
        down: 'تنزيل الواجهة',
        up: 'رفع الواجهة',
        clients: 'الأجهزة',
        uptime: 'المدة',
        navDash: 'الرئيسية',
        navSources: 'المصادر',
        navDev: 'الأجهزة',
        navStats: 'الإحصائيات',
        navSet: 'الإعدادات',
      }
    : {
        idle: platform === 'ios' ? 'NWPathMonitor · Physical iPhone' : 'Idle · Hardware required',
        start: platform === 'ios' ? 'Hotspot Setup & QR' : 'Start Local Hotspot',
        sourceA: 'Source A: Cellular Internet (4G / 5G)',
        sourceB: 'Source B: Existing Wi-Fi',
        sourceANote: platform === 'ios'
          ? 'Enabled manually in iOS Settings (Allow Others to Join); carrier support may be required.'
          : 'Full cellular forwarding requires user toggle in Android Settings due to TETHER_PRIVILEGED.',
        sourceBNote: platform === 'ios'
          ? 'Unsupported on iOS: App Store apps cannot repeat an existing Wi-Fi network as a separate hotspot. Use a travel router.'
          : 'Requires device STA+AP hardware concurrency (API 30+). If unsupported, use Mobile Data or an external travel router.',
        emptyDevices: platform === 'ios' ? 'User-Managed Registry (SwiftData)' : 'No Clients Discovered',
        emptyDevicesBody: platform === 'ios'
          ? 'iOS never exposes live Personal Hotspot clients, blocking, or bandwidth limits.'
          : 'Android 10+ SELinux blocks third-party reads of /proc/net/arp.',
        statsTitle: platform === 'ios' ? 'Device Interface Traffic (en0 / pdp_ip0)' : 'TrafficStats Totals',
        statsNote: platform === 'ios'
          ? 'Explicitly separates session interface/app bytes from hidden per-client hotspot usage.'
          : 'Uses device-wide TrafficStats deltas with zero fabricated per-client numbers.',
        down: 'Interface Down',
        up: 'Interface Up',
        clients: 'Registry',
        uptime: 'Uptime',
        navDash: 'Dashboard',
        navSources: 'Sources',
        navDev: 'Devices',
        navStats: 'Stats',
        navSet: 'Settings',
      };

  const isIosNavy = platform === 'ios';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {lang === 'ar' ? 'معاينة Android وiOS + مولّد QR الحقيقي' : 'Android & iOS Preview + Live Wi-Fi QR'}
          </h1>
          <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            {t.previewSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setPlatform('android')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                platform === 'android'
                  ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Android
            </button>
            <button
              type="button"
              onClick={() => setPlatform('ios')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                platform === 'ios'
                  ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              iOS
            </button>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="button"
              onClick={() => setDeviceSize('phone')}
              aria-label="Phone layout"
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                deviceSize === 'phone' ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.previewPhoneMode}</span>
            </button>
            <button
              type="button"
              onClick={() => setDeviceSize('tablet')}
              aria-label="Tablet layout"
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                deviceSize === 'tablet' ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              <Laptop className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.previewTabletMode}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_390px]">
        {/* Interactive Frame */}
        <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-100/70 p-6 dark:border-slate-800 dark:bg-slate-900/50">
          <p className="mb-4 text-center text-xs text-slate-600 dark:text-slate-400">
            {platform === 'ios'
              ? lang === 'ar'
                ? 'معاينة تصميم فقط — قراءة NWPathMonitor وإعدادات نقطة الاتصال الشخصية تتطلب جهاز iPhone فعلياً.'
                : 'UI design preview — live NWPathMonitor status and Personal Hotspot Settings require physical iPhone hardware.'
              : t.previewDisclaimer}
          </p>

          <div
            className={`flex w-full flex-col overflow-hidden rounded-[26px] border shadow-sm transition-all ${
              isIosNavy
                ? 'border-[#253A5D] bg-[#0A1325] text-slate-100'
                : 'border-slate-300 bg-slate-50 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100'
            } ${deviceSize === 'phone' ? 'max-w-[380px]' : 'max-w-[680px]'}`}
          >
            <div
              className={`flex items-center justify-between border-b px-5 py-3.5 ${
                isIosNavy
                  ? 'border-[#253A5D] bg-[#111E37]'
                  : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <span className="text-base font-semibold">NetBridge</span>
              <span
                dir="ltr"
                className={`font-mono text-[11px] ${
                  isIosNavy ? 'text-cyan-400' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {platform === 'android' ? 'Compose M3' : 'SwiftUI iOS 17+'}
              </span>
            </div>

            <div className="min-h-[440px] space-y-3 p-4">
              {screen === 'sources' && (
                <>
                  <button
                    type="button"
                    onClick={() => setSelectedSource('mobile')}
                    className={`w-full rounded-xl border p-4 text-start transition-colors ${
                      selectedSource === 'mobile'
                        ? isIosNavy
                          ? 'border-cyan-400 bg-cyan-500/10'
                          : 'border-cyan-500 bg-cyan-50/60 dark:border-cyan-400 dark:bg-cyan-950/30'
                        : isIosNavy
                          ? 'border-[#253A5D] bg-[#111E37]'
                          : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <p className="text-sm font-semibold">{copy.sourceA}</p>
                    <p className={`mt-1 text-xs leading-relaxed ${isIosNavy ? 'text-slate-300' : 'text-slate-600 dark:text-slate-400'}`}>
                      {copy.sourceANote}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedSource('wifi')}
                    className={`w-full rounded-xl border p-4 text-start transition-colors ${
                      selectedSource === 'wifi'
                        ? isIosNavy
                          ? 'border-amber-400 bg-amber-500/10'
                          : 'border-amber-500 bg-amber-50/60 dark:border-amber-400 dark:bg-amber-950/30'
                        : isIosNavy
                          ? 'border-[#253A5D] bg-[#111E37]'
                          : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <p className="text-sm font-semibold">{copy.sourceB}</p>
                    <p className={`mt-1 text-xs leading-relaxed ${isIosNavy ? 'text-slate-300' : 'text-slate-600 dark:text-slate-400'}`}>
                      {copy.sourceBNote}
                    </p>
                  </button>
                </>
              )}

              {screen === 'dashboard' && (
                <>
                  <div
                    className={`rounded-xl border p-4 ${
                      isIosNavy
                        ? 'border-[#253A5D] bg-[#111E37]'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <p className="text-sm font-semibold">{copy.idle}</p>
                    <p className={`mt-1 text-xs ${isIosNavy ? 'text-cyan-300' : 'text-slate-500 dark:text-slate-400'}`}>
                      {selectedSource === 'mobile' ? copy.sourceA : copy.sourceB}
                    </p>
                    <button
                      type="button"
                      onClick={() => setScreen('sources')}
                      className={`mt-4 w-full rounded-lg px-4 py-2.5 text-xs font-semibold text-white transition-colors ${
                        isIosNavy
                          ? 'bg-blue-500 hover:bg-blue-400'
                          : 'bg-sky-600/80 hover:bg-sky-600 dark:bg-sky-500/60'
                      }`}
                    >
                      {copy.start}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: copy.down, val: '— B/s' },
                      { label: copy.up, val: '— B/s' },
                      { label: copy.clients, val: '0' },
                      { label: copy.uptime, val: '00:00:00' },
                    ].map((tile) => (
                      <div
                        key={tile.label}
                        className={`rounded-xl border p-3.5 ${
                          isIosNavy
                            ? 'border-[#253A5D] bg-[#111E37]'
                            : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                        }`}
                      >
                        <p className={`text-[11px] ${isIosNavy ? 'text-slate-400' : 'text-slate-500 dark:text-slate-400'}`}>{tile.label}</p>
                        <p dir="ltr" className={`mt-1 inline-block font-mono text-sm font-semibold tabular-nums ${isIosNavy ? 'text-cyan-300' : ''}`}>
                          {tile.val}
                        </p>
                      </div>
                    ))}
                  </div>
                  {isIosNavy && (
                    <div className="rounded-xl border border-[#253A5D] bg-[#111E37] p-3.5 text-xs text-slate-300">
                      {lang === 'ar'
                        ? 'ملاحظة: يتم تفعيل نقطة الاتصال من إعدادات iOS. يمكن لجميع الأجهزة الاتصال بدون تطبيق.'
                        : 'Personal Hotspot is enabled in iOS Settings. Android, iPhone, Windows, and Mac join with no app required.'}
                    </div>
                  )}
                </>
              )}

              {screen === 'devices' && (
                <div className="space-y-3">
                  <div
                    className={`rounded-xl border p-4 ${
                      isIosNavy
                        ? 'border-[#253A5D] bg-[#111E37]'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <p className="text-sm font-semibold">{copy.emptyDevices}</p>
                    <p className={`mt-1.5 text-xs leading-relaxed ${isIosNavy ? 'text-slate-300' : 'text-slate-600 dark:text-slate-400'}`}>
                      {copy.emptyDevicesBody}
                    </p>
                  </div>

                  {isIosNavy && (
                    <div className="rounded-xl border border-[#253A5D] bg-[#111E37] p-4 space-y-2.5">
                      <p className="text-xs font-semibold text-cyan-300">
                        {lang === 'ar' ? 'إرشادات الاتصال حسب نوع الجهاز' : 'Cross-Device Connection Guide'}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {(['android', 'iphone', 'windows', 'mac'] as const).map((target) => (
                          <button
                            key={target}
                            type="button"
                            onClick={() => setGuideTarget(target)}
                            className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                              guideTarget === target
                                ? 'bg-cyan-400 text-[#0A1325]'
                                : 'border border-[#253A5D] text-slate-300'
                            }`}
                          >
                            {lang === 'ar' ? clientGuides[target].labelAr : clientGuides[target].labelEn}
                          </button>
                        ))}
                      </div>
                      <p className="text-xs leading-relaxed text-slate-300">
                        {lang === 'ar' ? clientGuides[guideTarget].tipAr : clientGuides[guideTarget].tipEn}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {screen === 'stats' && (
                <div className="space-y-3">
                  <div
                    className={`rounded-xl border p-4 ${
                      isIosNavy
                        ? 'border-[#253A5D] bg-[#111E37]'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <p className={`text-sm font-semibold ${isIosNavy ? 'text-cyan-300' : ''}`}>{copy.statsTitle}</p>
                    <p className={`mt-1.5 text-xs leading-relaxed ${isIosNavy ? 'text-slate-300' : 'text-slate-600 dark:text-slate-400'}`}>
                      {copy.statsNote}
                    </p>
                  </div>
                  <div
                    className={`rounded-xl border p-4 space-y-2 ${
                      isIosNavy
                        ? 'border-[#253A5D] bg-[#111E37]'
                        : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                    }`}
                  >
                    <p className="text-xs font-medium">{lang === 'ar' ? 'استقرار المسار (NWPathMonitor)' : 'Path Stability (NWPathMonitor)'}</p>
                    <p dir="ltr" className={`inline-block font-mono text-xl font-semibold tabular-nums ${isIosNavy ? 'text-emerald-400' : 'text-emerald-600'}`}>
                      — %
                    </p>
                    <p className={`text-[11px] ${isIosNavy ? 'text-slate-400' : 'text-slate-500'}`}>
                      {lang === 'ar' ? 'يبدأ التسجيل على الهاتف الفعلي.' : 'Live chart populates on physical hardware.'}
                    </p>
                  </div>
                </div>
              )}

              {screen === 'settings' && (
                <div
                  className={`rounded-xl border p-4 text-xs space-y-1.5 ${
                    isIosNavy
                      ? 'border-[#253A5D] bg-[#111E37] text-slate-200'
                      : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  <p>{isIosNavy ? 'Dark Navy (Default)' : isDark ? 'Dark Theme Active' : 'Light Theme Active'}</p>
                  <p>{lang === 'ar' ? 'اللغة: العربية (RTL)' : 'Language: English (LTR)'}</p>
                  <p dir="ltr" className={`inline-block font-mono ${isIosNavy ? 'text-cyan-300' : 'text-slate-500 dark:text-slate-400'}`}>
                    {platform === 'android' ? 'minSdk 24 · targetSdk 35' : 'iOS 17.0+ · App Store Ready'}
                  </p>
                </div>
              )}
            </div>

            <nav
              className={`grid grid-cols-5 border-t ${
                isIosNavy
                  ? 'border-[#253A5D] bg-[#111E37]'
                  : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              {[
                { id: 'dashboard' as const, label: copy.navDash, Icon: Wifi },
                { id: 'sources' as const, label: copy.navSources, Icon: Radio },
                { id: 'devices' as const, label: copy.navDev, Icon: Users },
                { id: 'stats' as const, label: copy.navStats, Icon: Activity },
                { id: 'settings' as const, label: copy.navSet, Icon: Settings },
              ].map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setScreen(id)}
                  className={`flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition-colors ${
                    screen === id
                      ? isIosNavy
                        ? 'text-cyan-400'
                        : 'text-sky-600 dark:text-sky-400'
                      : isIosNavy
                        ? 'text-slate-400 hover:text-slate-200'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span className="truncate">{label}</span>
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Live IEEE 802.11 Validator + Real Scannable QR Code + CSPRNG Password Generator */}
        <aside className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t.previewValidatorHeading}
            </h2>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {t.previewValidatorDesc}
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="validator-ssid" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t.previewSsidLabel}
            </label>
            <input
              id="validator-ssid"
              type="text"
              value={ssid}
              onChange={(e) => setSsid(e.target.value)}
              className={`w-full rounded-lg border bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:outline-none dark:bg-slate-950 dark:text-slate-100 ${
                ssidResult.valid ? 'border-slate-300 focus:border-sky-500 dark:border-slate-700' : 'border-rose-500'
              }`}
            />
            <p dir="ltr" className={`inline-block text-xs tabular-nums ${ssidResult.valid ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
              {ssidResult.bytes ?? 0} / 32 UTF-8 bytes
            </p>
          </div>

          <div className="flex items-center gap-2">
            {(['WPA', 'SAE', 'nopass'] as const).map((proto) => (
              <button
                key={proto}
                type="button"
                onClick={() => setSecurity(proto)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                  security === proto
                    ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                    : 'border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                {proto === 'WPA' ? 'WPA2' : proto === 'SAE' ? 'WPA3' : 'Open'}
              </button>
            ))}
          </div>

          {security !== 'nopass' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="validator-pass" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {t.previewPassLabel}
                </label>
                <button
                  type="button"
                  onClick={handleGeneratePassword}
                  className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:underline dark:text-sky-400"
                >
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{lang === 'ar' ? 'توليد آمن' : 'Generate'}</span>
                </button>
              </div>
              <div className="relative" dir="ltr">
                <input
                  id="validator-pass"
                  type={showPass ? 'text' : 'password'}
                  value={passphrase}
                  onChange={(e) => setPassphrase(e.target.value)}
                  className={`w-full rounded-lg border bg-white py-2 pl-3 pr-10 font-mono text-sm text-slate-900 focus:outline-none dark:bg-slate-950 dark:text-slate-100 ${
                    passResult.valid ? 'border-slate-300 focus:border-sky-500 dark:border-slate-700' : 'border-rose-500'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((prev) => !prev)}
                  aria-label={showPass ? 'Hide passphrase' : 'Show passphrase'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          {/* Real Scannable QR Image */}
          <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            {qrDataUrl ? (
              <div className="flex flex-col items-center gap-3">
                <img
                  src={qrDataUrl}
                  alt={`Wi-Fi QR code for ${ssid}`}
                  className="h-44 w-44 rounded-xl border border-slate-200 bg-white p-2"
                />
                <button
                  type="button"
                  onClick={handleDownloadQr}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{lang === 'ar' ? 'حفظ صورة QR' : 'Save QR PNG'}</span>
                </button>
              </div>
            ) : (
              <p className="text-center text-xs text-rose-600 dark:text-rose-400">
                {lang === 'ar' ? 'أصلح بيانات الشبكة لتوليد رمز QR.' : 'Fix SSID / passphrase errors to generate QR.'}
              </p>
            )}

            <div className="overflow-x-auto rounded-lg bg-slate-950 p-3 font-mono text-[11px] text-sky-300" dir="ltr">
              {qrPayload ?? 'Invalid configuration'}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
