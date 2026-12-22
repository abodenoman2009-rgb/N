import { useMemo, useState } from 'react';
import { ANDROID_PERMISSIONS } from '../data/compatibilityData';
import { UI_COPY, type Lang } from '../data/i18n';
import { filterPermissions, type AccessTier } from '../utils/projectMetrics';

interface PermissionsViewProps {
  lang: Lang;
}

const API_OPTIONS = [
  { api: 24, label: 'Android 7.0 (API 24)' },
  { api: 26, label: 'Android 8.0 (API 26)' },
  { api: 29, label: 'Android 10 (API 29)' },
  { api: 31, label: 'Android 12 (API 31)' },
  { api: 33, label: 'Android 13 (API 33)' },
  { api: 34, label: 'Android 14 (API 34)' },
  { api: 35, label: 'Android 15 (API 35)' },
];

export function PermissionsView({ lang }: PermissionsViewProps) {
  const t = UI_COPY[lang];
  const [tier, setTier] = useState<AccessTier | 'all'>('all');
  const [targetApi, setTargetApi] = useState<number>(35);

  const items = useMemo(
    () => filterPermissions(ANDROID_PERMISSIONS, tier, targetApi),
    [tier, targetApi]
  );

  const tierLabel = (value: AccessTier) => {
    switch (value) {
      case 'public':
        return t.tierPublic;
      case 'special':
        return t.tierSpecial;
      case 'privileged':
        return t.tierPrivileged;
      case 'oem_root':
        return t.tierOem;
    }
  };

  const tierTextClass = (value: AccessTier) => {
    switch (value) {
      case 'public':
        return 'text-emerald-700 dark:text-emerald-400';
      case 'special':
        return 'text-sky-700 dark:text-sky-400';
      case 'privileged':
        return 'text-amber-700 dark:text-amber-400';
      case 'oem_root':
        return 'text-rose-700 dark:text-rose-400';
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {t.permTitle}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">{t.permSubtitle}</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter permissions by access tier">
          {(['all', 'public', 'special', 'privileged', 'oem_root'] as const).map((entry) => {
            const active = tier === entry;
            const label =
              entry === 'all' ? t.tierAll : tierLabel(entry);
            return (
              <button
                key={entry}
                type="button"
                onClick={() => setTier(entry)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                    : 'border border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <label
            htmlFor="api-level-select"
            className="text-xs font-medium text-slate-600 whitespace-nowrap dark:text-slate-400"
          >
            {t.targetApiLabel}
          </label>
          <select
            id="api-level-select"
            value={targetApi}
            onChange={(e) => setTargetApi(Number(e.target.value))}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            {API_OPTIONS.map((opt) => (
              <option key={opt.api} value={opt.api}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results list */}
      <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
        {items.length === 0 ? (
          <p className="p-6 text-sm text-slate-500 dark:text-slate-400">
            {lang === 'ar'
              ? 'لا توجد أذونات تنطبق على هذه التصفية وإصدار Android المحدد.'
              : 'No permissions match this access tier and Android API version.'}
          </p>
        ) : (
          items.map((perm) => (
            <div key={perm.id} className="space-y-2 p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100" dir="ltr">
                  {perm.name}
                </h2>
                <p className={`text-xs font-medium ${tierTextClass(perm.tier)}`}>
                  {tierLabel(perm.tier)} · API {perm.minApi}
                  {perm.maxApi ? `–${perm.maxApi}` : '+'}
                  {perm.runtimePrompt
                    ? lang === 'ar'
                      ? ' · طلب وقت التشغيل'
                      : ' · Runtime prompt'
                    : ''}
                </p>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300">
                {lang === 'ar' ? perm.purposeAr : perm.purposeEn}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                <strong className="font-medium text-slate-700 dark:text-slate-300">
                  {lang === 'ar' ? 'القيد: ' : 'Limitation: '}
                </strong>
                {lang === 'ar' ? perm.limitationAr : perm.limitationEn}
              </p>
              <p className="text-xs text-sky-800 dark:text-sky-300">
                <strong className="font-medium">
                  {lang === 'ar' ? 'البديل في NetBridge: ' : 'NetBridge strategy: '}
                </strong>
                {lang === 'ar' ? perm.alternativeAr : perm.alternativeEn}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
