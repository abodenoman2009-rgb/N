import { useMemo, useState } from 'react';
import { Eye, EyeOff, Laptop, Settings, Smartphone, Users, Wifi } from 'lucide-react';
import { UI_COPY, type Lang } from '../data/i18n';
import {
  buildWifiQrPayload,
  validateSsid,
  validateWpa2Passphrase,
} from '../utils/projectMetrics';

interface AndroidPreviewViewProps {
  lang: Lang;
  isDark: boolean;
}

type PreviewScreen = 'dashboard' | 'devices' | 'settings';

export function AndroidPreviewView({ lang, isDark }: AndroidPreviewViewProps) {
  const t = UI_COPY[lang];
  const [screen, setScreen] = useState<PreviewScreen>('dashboard');
  const [deviceSize, setDeviceSize] = useState<'phone' | 'tablet'>('phone');
  const [ssid, setSsid] = useState('NetBridge-Host');
  const [passphrase, setPassphrase] = useState('Bridge2026');
  const [showPass, setShowPass] = useState(false);

  const ssidResult = useMemo(() => validateSsid(ssid), [ssid]);
  const passResult = useMemo(() => validateWpa2Passphrase(passphrase), [passphrase]);
  const qrPayload = useMemo(
    () => (ssidResult.valid && passResult.valid ? buildWifiQrPayload(ssid, passphrase) : null),
    [ssid, passphrase, ssidResult.valid, passResult.valid]
  );

  const formatSsidError = () => {
    if (ssidResult.code === 'ssid_empty') {
      return lang === 'ar' ? 'اسم الشبكة لا يمكن أن يكون فارغاً.' : 'SSID cannot be empty.';
    }
    if (ssidResult.code === 'ssid_too_long') {
      return lang === 'ar'
        ? `تجاوز الحد الأقصى: ${ssidResult.bytes} / 32 بايت UTF-8.`
        : `Exceeds 32-byte limit: ${ssidResult.bytes} / 32 UTF-8 bytes.`;
    }
    return lang === 'ar'
      ? `صالح (${ssidResult.bytes} / 32 بايت UTF-8)`
      : `Valid (${ssidResult.bytes} / 32 UTF-8 bytes)`;
  };

  const formatPassError = () => {
    if (passResult.code === 'pass_short') {
      return lang === 'ar' ? 'يجب أن تكون 8 أحرف على الأقل.' : 'Must be at least 8 characters.';
    }
    if (passResult.code === 'pass_long') {
      return lang === 'ar' ? 'الحد الأقصى 63 حرفاً.' : 'Maximum 63 characters.';
    }
    if (passResult.code === 'pass_non_ascii') {
      return lang === 'ar'
        ? 'معيار WPA2 يقبل أحرف ASCII فقط.'
        : 'WPA2-PSK requires printable ASCII characters only.';
    }
    return lang === 'ar'
      ? `صالح (${passphrase.length} / 63 حرفاً)`
      : `Valid (${passphrase.length} / 63 chars)`;
  };

  const phoneCopy = lang === 'ar'
    ? {
        idle: 'متوقف · يتطلب جهاز Android فعلي',
        upstream: 'الإنترنت الأساسي: غير متاح في المتصفح',
        start: 'تشغيل نقطة الاتصال المحلية',
        openSys: 'فتح إعدادات نقطة اتصال النظام',
        down: 'سرعة التنزيل',
        up: 'سرعة الرفع',
        clients: 'الأجهزة المتصلة',
        uptime: 'مدة التشغيل',
        total: 'إجمالي البيانات',
        emptyDevices: 'لم يتم اكتشاف أجهزة',
        emptyDevicesBody: 'لا يعرض التطبيق أي أجهزة وهمية. على Android 10+ يقيد SELinux قراءة /proc/net/arp للتطبيقات العادية.',
        navDash: 'الرئيسية',
        navDev: 'الأجهزة',
        navSet: 'الإعدادات',
        modeLocal: 'LocalOnlyHotspot (API 26+)',
        themeLabel: isDark ? 'المظهر الداكن مفعّل' : 'المظهر الفاتح مفعّل',
        langLabel: 'اللغة: العربية (RTL)',
      }
    : {
        idle: 'Idle · Hardware required',
        upstream: 'Upstream Internet: Unavailable in browser',
        start: 'Start Local Hotspot',
        openSys: 'Open System Hotspot Settings',
        down: 'Download Speed',
        up: 'Upload Speed',
        clients: 'Connected Devices',
        uptime: 'Uptime',
        total: 'Total Data Usage',
        emptyDevices: 'No Clients Discovered',
        emptyDevicesBody: 'NetBridge never fabricates client lists. Android 10+ SELinux blocks third-party reads of /proc/net/arp.',
        navDash: 'Dashboard',
        navDev: 'Devices',
        navSet: 'Settings',
        modeLocal: 'LocalOnlyHotspot (API 26+)',
        themeLabel: isDark ? 'Dark Theme Active' : 'Light Theme Active',
        langLabel: 'Language: English (LTR)',
      };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {t.previewTitle}
          </h1>
          <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            {t.previewSubtitle}
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900 shrink-0 self-start">
          <button
            type="button"
            onClick={() => setDeviceSize('phone')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
              deviceSize === 'phone'
                ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.previewPhoneMode}</span>
          </button>
          <button
            type="button"
            onClick={() => setDeviceSize('tablet')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
              deviceSize === 'tablet'
                ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            <Laptop className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.previewTabletMode}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* Interactive Android Frame */}
        <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-100/70 p-6 dark:border-slate-800 dark:bg-slate-900/50">
          <p className="mb-4 text-center text-xs text-slate-600 dark:text-slate-400">
            {t.previewDisclaimer}
          </p>

          <div
            className={`flex w-full flex-col overflow-hidden rounded-[26px] border border-slate-300 bg-slate-50 shadow-sm transition-all dark:border-slate-700 dark:bg-slate-950 ${
              deviceSize === 'phone' ? 'max-w-[360px]' : 'max-w-[660px]'
            }`}
          >
            {/* App Top Bar */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900">
              <span className="text-base font-semibold text-slate-900 dark:text-slate-100">
                NetBridge
              </span>
              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                Material 3
              </span>
            </div>

            {/* Body */}
            <div className="min-h-[420px] space-y-3 p-4">
              {screen === 'dashboard' && (
                <>
                  <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                    <p className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                      {phoneCopy.idle}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {phoneCopy.upstream}
                    </p>
                    <div className="mt-4 space-y-2">
                      <button
                        type="button"
                        disabled
                        title={t.previewDisclaimer}
                        className="w-full cursor-not-allowed rounded-lg bg-sky-600/60 px-4 py-2.5 text-xs font-medium text-white dark:bg-sky-500/40 dark:text-slate-200"
                      >
                        {phoneCopy.start}
                      </button>
                      <button
                        type="button"
                        onClick={() => setScreen('settings')}
                        className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                      >
                        {phoneCopy.openSys}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{phoneCopy.down}</p>
                      <p dir="ltr" className="mt-1 inline-block font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                        — B/s
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{phoneCopy.up}</p>
                      <p dir="ltr" className="mt-1 inline-block font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                        — B/s
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{phoneCopy.clients}</p>
                      <p dir="ltr" className="mt-1 inline-block font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                        0
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{phoneCopy.uptime}</p>
                      <p dir="ltr" className="mt-1 inline-block font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                        00:00:00
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{phoneCopy.total}</p>
                    <p dir="ltr" className="mt-1 inline-block font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                      — ↓ / — ↑
                    </p>
                  </div>
                </>
              )}

              {screen === 'devices' && (
                <div className="rounded-xl border border-slate-200 bg-white p-5 text-start dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {phoneCopy.emptyDevices}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {phoneCopy.emptyDevicesBody}
                  </p>
                </div>
              )}

              {screen === 'settings' && (
                <div className="space-y-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {t.previewSsidLabel}
                    </p>
                    <p className="mt-1 font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {ssid || '—'}
                    </p>
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                      {phoneCopy.modeLocal}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 space-y-1.5">
                    <p>{phoneCopy.themeLabel}</p>
                    <p>{phoneCopy.langLabel}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom NavigationBar */}
            <nav className="grid grid-cols-3 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              {[
                { id: 'dashboard' as const, label: phoneCopy.navDash, Icon: Wifi },
                { id: 'devices' as const, label: phoneCopy.navDev, Icon: Users },
                { id: 'settings' as const, label: phoneCopy.navSet, Icon: Settings },
              ].map(({ id, label, Icon }) => {
                const active = screen === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setScreen(id)}
                    className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                      active
                        ? 'text-sky-600 dark:text-sky-400'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Live IEEE 802.11 Validator */}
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
                ssidResult.valid
                  ? 'border-slate-300 focus:border-sky-500 dark:border-slate-700'
                  : 'border-rose-500 focus:border-rose-500'
              }`}
            />
            <p
              className={`text-xs tabular-nums ${
                ssidResult.valid ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatSsidError()}
            </p>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="validator-pass" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              {t.previewPassLabel}
            </label>
            <div className="relative" dir="ltr">
              <input
                id="validator-pass"
                type={showPass ? 'text' : 'password'}
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                className={`w-full rounded-lg border bg-white py-2 pl-3 pr-10 font-mono text-sm text-slate-900 focus:outline-none dark:bg-slate-950 dark:text-slate-100 ${
                  passResult.valid
                    ? 'border-slate-300 focus:border-sky-500 dark:border-slate-700'
                    : 'border-rose-500 focus:border-rose-500'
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
            <p
              className={`text-xs tabular-nums ${
                passResult.valid ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatPassError()}
            </p>
          </div>

          <div className="space-y-1.5 border-t border-slate-200 pt-4 dark:border-slate-800">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              {t.previewQrLabel}
            </p>
            <div className="overflow-x-auto rounded-lg bg-slate-950 p-3 font-mono text-xs text-sky-300" dir="ltr">
              {qrPayload ?? 'Fix SSID / WPA2 errors to generate payload'}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
