import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, Search } from 'lucide-react';
import { UI_COPY, type Lang } from '../data/i18n';
import {
  filterProjectFiles,
  formatByteSize,
  type PlatformId,
  type ProjectFile,
  type ProjectLayer,
} from '../utils/projectMetrics';

interface CodeExplorerViewProps {
  lang: Lang;
  files: ProjectFile[];
  selectedPlatform: PlatformId | 'all';
  selectedLayer: ProjectLayer;
  selectedPath: string;
  onSelectPlatform: (platform: PlatformId | 'all') => void;
  onSelectLayer: (layer: ProjectLayer) => void;
  onSelectPath: (path: string) => void;
}

const LAYERS: Array<{ id: ProjectLayer; labelEn: string; labelAr: string }> = [
  { id: 'all', labelEn: 'All', labelAr: 'الكل' },
  { id: 'network', labelEn: 'Network / Sec', labelAr: 'الشبكات والأمان' },
  { id: 'ui', labelEn: 'UI / Views', labelAr: 'الواجهة' },
  { id: 'domain', labelEn: 'Domain / Models', labelAr: 'النماذج' },
  { id: 'data', labelEn: 'Room Data', labelAr: 'البيانات' },
  { id: 'service', labelEn: 'Services / DI', labelAr: 'الخدمات' },
  { id: 'gradle', labelEn: 'Config / Plist', labelAr: 'الإعدادات' },
  { id: 'resources', labelEn: 'Resources', labelAr: 'الموارد' },
  { id: 'tests', labelEn: 'Tests', labelAr: 'الاختبارات' },
  { id: 'docs', labelEn: 'Docs', labelAr: 'التوثيق' },
];

export function CodeExplorerView({
  lang,
  files,
  selectedPlatform,
  selectedLayer,
  selectedPath,
  onSelectPlatform,
  onSelectLayer,
  onSelectPath,
}: CodeExplorerViewProps) {
  const t = UI_COPY[lang];
  const [query, setQuery] = useState('');
  const [copied, setCopied] = useState(false);

  const filtered = useMemo(
    () => filterProjectFiles(files, query, selectedLayer, selectedPlatform),
    [files, query, selectedLayer, selectedPlatform]
  );

  const activeFile = useMemo(() => {
    const exact = filtered.find((f) => `${f.platform}:${f.path}` === selectedPath || f.path === selectedPath);
    return exact ?? filtered[0] ?? null;
  }, [filtered, selectedPath]);

  const lines = useMemo(
    () => (activeFile ? activeFile.content.replace(/\r\n/g, '\n').split('\n') : []),
    [activeFile]
  );

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadSingle = () => {
    if (!activeFile) return;
    const blob = new Blob([activeFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = activeFile.name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          {t.codeTitle}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {lang === 'ar'
            ? 'يُقرأ كل ملف أدناه مباشرة من مجلدي android-project وios-project ويُضمَّن كما هو في ملف ZIP.'
            : 'Every file below is read directly from android-project/ and ios-project/ and bundled identically into the ZIP download.'}
        </p>
      </div>

      {/* Platform Switcher + Search + Layer Filters */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900 shrink-0" role="group" aria-label="Filter by platform">
            {([
              { id: 'all', labelEn: 'All Platforms', labelAr: 'الكل' },
              { id: 'android', labelEn: 'Android (Kotlin)', labelAr: 'Android' },
              { id: 'ios', labelEn: 'iOS (Swift)', labelAr: 'iOS' },
            ] as const).map((plat) => (
              <button
                key={plat.id}
                type="button"
                onClick={() => onSelectPlatform(plat.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedPlatform === plat.id
                    ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100'
                }`}
              >
                {lang === 'ar' ? plat.labelAr : plat.labelEn}
              </button>
            ))}
          </div>

          <div className="relative min-w-[220px] flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 start-3"
              aria-hidden="true"
            />
            <label htmlFor="code-search" className="sr-only">
              {t.searchPlaceholder}
            </label>
            <input
              id="code-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-lg border border-slate-300 bg-white py-2 ps-9 pe-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by architecture layer">
          {LAYERS.map((layer) => {
            const active = selectedLayer === layer.id;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => onSelectLayer(layer.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {lang === 'ar' ? layer.labelAr : layer.labelEn}
              </button>
            );
          })}
        </div>
      </div>

      {/* Split IDE Pane */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
        <div className="max-h-[620px] overflow-y-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          {filtered.length === 0 ? (
            <p className="p-4 text-xs text-slate-500 dark:text-slate-400">{t.noFilesMatch}</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {filtered.map((file) => {
                const key = `${file.platform}:${file.path}`;
                const isSelected = activeFile?.platform === file.platform && activeFile?.path === file.path;
                return (
                  <li key={key}>
                    <button
                      type="button"
                      onClick={() => onSelectPath(key)}
                      className={`flex w-full items-start gap-2.5 px-3.5 py-2.5 text-start transition-colors ${
                        isSelected
                          ? 'bg-sky-50 text-sky-900 dark:bg-sky-950/40 dark:text-sky-200'
                          : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <FileCode2
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          isSelected ? 'text-sky-600 dark:text-sky-400' : 'text-slate-400'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1" dir="ltr">
                        <span className="block truncate font-mono text-xs font-medium">
                          {file.name}
                        </span>
                        <span className="block truncate text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                          {file.platform} · {file.platform === 'ios' && file.layer === 'gradle' ? 'config' : file.layer} · {file.lines} lines
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          {activeFile ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
                <div className="min-w-0" dir="ltr">
                  <p className="truncate font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {activeFile.platform === 'android' ? 'android-project/' : 'ios-project/'}{activeFile.path}
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                    {activeFile.platform} · {activeFile.lines} lines · {formatByteSize(activeFile.bytes)} · {activeFile.platform === 'ios' && activeFile.layer === 'gradle' ? 'config' : activeFile.layer}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copied ? t.copied : t.copyFile}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadSingle}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>{t.saveFile}</span>
                  </button>
                </div>
              </div>

              <div className="max-h-[560px] overflow-auto bg-slate-950 p-4 text-slate-100" dir="ltr">
                <pre className="font-mono text-xs leading-relaxed">
                  {lines.map((line, index) => (
                    <div key={index} className="table-row">
                      <span className="table-cell select-none pe-4 text-end text-slate-500 tabular-nums">
                        {index + 1}
                      </span>
                      <span className="table-cell whitespace-pre">{line || ' '}</span>
                    </div>
                  ))}
                </pre>
              </div>
            </>
          ) : (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {t.noFilesMatch}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
