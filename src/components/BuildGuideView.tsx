import { useEffect, useState } from 'react';
import { Check, CheckSquare, Copy, RotateCcw, Square } from 'lucide-react';
import { BUILD_QA_CHECKLIST } from '../data/compatibilityData';
import { UI_COPY, type Lang } from '../data/i18n';

interface BuildGuideViewProps {
  lang: Lang;
}

const STORAGE_KEY = 'netbridge_qa_checklist_v1';

export function BuildGuideView({ lang }: BuildGuideViewProps) {
  const t = UI_COPY[lang];
  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {
      // Ignore storage quota issues
    }
  }, [checkedIds]);

  const toggle = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const copyCommand = async (id: string, command: string) => {
    try {
      await navigator.clipboard.writeText(command);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      setCopiedId(null);
    }
  };

  const completed = checkedIds.length;
  const total = BUILD_QA_CHECKLIST.length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {t.buildTitle}
          </h1>
          <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            {t.buildSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCheckedIds([])}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 self-start"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.resetProgress}</span>
        </button>
      </div>

      {/* Progress summary */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-slate-700 dark:text-slate-300">{t.progressLabel}</span>
          <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {completed}/{total} · {percent}%
          </span>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full bg-sky-600 transition-all duration-200 dark:bg-sky-500"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>

      {/* Interactive checklist */}
      <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
        {BUILD_QA_CHECKLIST.map((item) => {
          const isDone = checkedIds.includes(item.id);
          return (
            <div key={item.id} className="space-y-3 p-5">
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isDone}
                  onClick={() => toggle(item.id)}
                  className="mt-0.5 text-sky-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 dark:text-sky-400"
                  aria-label={lang === 'ar' ? item.titleAr : item.titleEn}
                >
                  {isDone ? <CheckSquare className="h-5 w-5" /> : <Square className="h-5 w-5 text-slate-400" />}
                </button>
                <div className="min-w-0 flex-1 space-y-1">
                  <button
                    type="button"
                    onClick={() => toggle(item.id)}
                    className={`text-start text-sm font-semibold ${
                      isDone
                        ? 'text-slate-400 line-through dark:text-slate-500'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {lang === 'ar' ? item.titleAr : item.titleEn}
                  </button>
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {lang === 'ar' ? item.detailAr : item.detailEn}
                  </p>
                </div>
              </div>

              {item.command && (
                <div className="ms-8 flex items-center justify-between gap-3 rounded-lg bg-slate-950 px-3.5 py-2.5" dir="ltr">
                  <code className="overflow-x-auto font-mono text-xs text-sky-300">
                    {item.command}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyCommand(item.id, item.command!)}
                    className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    {copiedId === item.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copiedId === item.id ? t.copied : t.copyFile}</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
