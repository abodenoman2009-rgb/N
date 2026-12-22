import { useEffect, useMemo, useState } from 'react';
import JSZip from 'jszip';
import {
  CheckSquare,
  Code2,
  Download,
  Eye,
  Languages,
  LayoutDashboard,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { AndroidPreviewView } from './components/AndroidPreviewView';
import { BuildGuideView } from './components/BuildGuideView';
import { CodeExplorerView } from './components/CodeExplorerView';
import { OverviewView } from './components/OverviewView';
import { PermissionsView } from './components/PermissionsView';
import { UI_COPY, type Lang } from './data/i18n';
import {
  ALL_PROJECT_FILES,
  ANDROID_PROJECT_FILES,
  IOS_PROJECT_FILES,
} from './data/projectBundle';
import {
  analyzeProjectFiles,
  type PlatformId,
  type ProjectLayer,
} from './utils/projectMetrics';

type SectionId = 'overview' | 'code' | 'permissions' | 'preview' | 'build';

const PREF_THEME_KEY = 'netbridge_theme_dark';
const PREF_LANG_KEY = 'netbridge_lang';

export default function App() {
  const [activeSection, setActiveSection] = useState<SectionId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(PREF_THEME_KEY);
      if (saved !== null) return saved === 'true';
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  const [lang, setLang] = useState<Lang>(() => {
    try {
      return localStorage.getItem(PREF_LANG_KEY) === 'ar' ? 'ar' : 'en';
    } catch {
      return 'en';
    }
  });

  const [codePlatform, setCodePlatform] = useState<PlatformId | 'all'>('all');
  const [codeLayer, setCodeLayer] = useState<ProjectLayer>('all');
  const [selectedFilePath, setSelectedFilePath] = useState<string>(
    'android:app/src/main/java/com/netbridge/network/NetworkSourceManager.kt'
  );

  const metrics = useMemo(() => analyzeProjectFiles(ALL_PROJECT_FILES), []);
  const t = UI_COPY[lang];

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(PREF_THEME_KEY, String(isDark));
    } catch {
      // Ignore
    }
  }, [isDark]);

  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(PREF_LANG_KEY, lang);
    } catch {
      // Ignore
    }
  }, [lang]);

  const handleDownloadZip = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    try {
      const zip = new JSZip();
      const androidFolder = zip.folder('NetBridge/android-project');
      const iosFolder = zip.folder('NetBridge/ios-project');
      if (androidFolder) {
        for (const file of ANDROID_PROJECT_FILES) {
          androidFolder.file(file.path, file.content);
        }
      }
      if (iosFolder) {
        for (const file of IOS_PROJECT_FILES) {
          iosFolder.file(file.path, file.content);
        }
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'NetBridge-Android-and-iOS.zip';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } finally {
      setIsDownloading(false);
    }
  };

  const navItems: Array<{ id: SectionId; label: string; Icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: t.navOverview, Icon: LayoutDashboard },
    { id: 'code', label: t.navCode, Icon: Code2 },
    { id: 'permissions', label: t.navPermissions, Icon: ShieldCheck },
    { id: 'preview', label: t.navPreview, Icon: Eye },
    { id: 'build', label: t.navBuild, Icon: CheckSquare },
  ];

  const activeNavLabel = navItems.find((item) => item.id === activeSection)?.label ?? t.navOverview;

  const navigateTo = (id: SectionId) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
  };

  const handleNavigateCode = (
    layer: ProjectLayer = 'all',
    filePath?: string,
    platform: PlatformId | 'all' = 'all'
  ) => {
    setCodePlatform(platform);
    setCodeLayer(layer);
    if (filePath) setSelectedFilePath(filePath);
    navigateTo('code');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-e border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:flex">
          <div className="flex h-16 items-center border-b border-slate-200 px-6 dark:border-slate-800">
            <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap dark:text-slate-100">
              {t.brand}
            </span>
          </div>

          <nav className="flex-1 space-y-1 p-3" aria-label="Main navigation">
            {navItems.map(({ id, label, Icon }) => {
              const active = activeSection === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => navigateTo(id)}
                  className={`flex min-h-[42px] w-full items-center gap-3 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          <div className="border-t border-slate-200 px-5 py-4 text-xs leading-relaxed text-slate-500 dark:border-slate-800 dark:text-slate-400">
            {lang === 'ar'
              ? 'Android Studio (Kotlin) · Xcode (SwiftUI iOS 17+)'
              : 'Android Studio (Kotlin) · Xcode (SwiftUI iOS 17+)'}
          </div>
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-950/50"
              onClick={() => setMobileMenuOpen(false)}
              aria-hidden="true"
            />
            <aside className="relative z-10 flex w-64 max-w-[80vw] flex-col bg-white shadow-xl dark:bg-slate-900">
              <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
                <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
                  {t.brand}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 space-y-1 p-3" aria-label="Mobile navigation">
                {navItems.map(({ id, label, Icon }) => {
                  const active = activeSection === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => navigateTo(id)}
                      className={`flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3.5 py-2 text-sm font-medium ${
                        active
                          ? 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300'
                          : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </nav>
            </aside>
          </div>
        )}

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8 dark:border-slate-800 dark:bg-slate-900/95">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Menu className="h-5 w-5" />
              </button>
              <p className="truncate text-sm text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-slate-900 dark:text-slate-100">{t.brand}</span>
                <span className="mx-2 hidden text-slate-300 sm:inline dark:text-slate-600">/</span>
                <span className="hidden sm:inline">{activeNavLabel}</span>
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setLang((prev) => (prev === 'en' ? 'ar' : 'en'))}
                aria-label={lang === 'en' ? 'Switch language to Arabic' : 'Switch language to English'}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'en' ? 'العربية' : 'EN'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={handleDownloadZip}
                disabled={isDownloading}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-sky-700 disabled:opacity-60 whitespace-nowrap shrink-0 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">
                  {isDownloading
                    ? t.downloading
                    : lang === 'ar'
                      ? 'تنزيل Android + iOS'
                      : 'Download Android + iOS'}
                </span>
              </button>
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
            {activeSection === 'overview' && (
              <OverviewView
                lang={lang}
                metrics={metrics}
                onNavigateCode={handleNavigateCode}
                onNavigatePreview={() => navigateTo('preview')}
              />
            )}
            {activeSection === 'code' && (
              <CodeExplorerView
                lang={lang}
                files={ALL_PROJECT_FILES}
                selectedPlatform={codePlatform}
                selectedLayer={codeLayer}
                selectedPath={selectedFilePath}
                onSelectPlatform={setCodePlatform}
                onSelectLayer={setCodeLayer}
                onSelectPath={setSelectedFilePath}
              />
            )}
            {activeSection === 'permissions' && <PermissionsView lang={lang} />}
            {activeSection === 'preview' && <AndroidPreviewView lang={lang} isDark={isDark} />}
            {activeSection === 'build' && <BuildGuideView lang={lang} />}
          </main>
        </div>
      </div>
    </div>
  );
}
