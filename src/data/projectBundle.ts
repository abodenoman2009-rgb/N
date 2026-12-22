import {
  countLines,
  detectProjectLayer,
  getUtf8ByteLength,
  type PlatformId,
  type ProjectFile,
} from '../utils/projectMetrics';

// Single source of truth: directly bundles real files inside /android-project/ AND /ios-project/
const androidModules = import.meta.glob('../../android-project/**/*', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const iosModules = import.meta.glob('../../ios-project/**/*', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function mapModules(
  modules: Record<string, string>,
  prefix: string,
  platform: PlatformId
): ProjectFile[] {
  return Object.entries(modules).map(([fullPath, content]) => {
    const cleanPath = fullPath.startsWith(prefix) ? fullPath.slice(prefix.length) : fullPath;
    const segments = cleanPath.split('/');
    const name = segments[segments.length - 1] ?? cleanPath;
    const dotIndex = name.lastIndexOf('.');
    const extension = dotIndex >= 0 ? name.slice(dotIndex + 1).toLowerCase() : '';
    const safeContent = typeof content === 'string' ? content : '';

    return {
      platform,
      path: cleanPath,
      name,
      extension,
      content: safeContent,
      lines: countLines(safeContent),
      bytes: getUtf8ByteLength(safeContent),
      layer: detectProjectLayer(cleanPath),
    };
  });
}

export const ANDROID_PROJECT_FILES: ProjectFile[] = mapModules(
  androidModules,
  '../../android-project/',
  'android'
).sort((a, b) => a.path.localeCompare(b.path));

export const IOS_PROJECT_FILES: ProjectFile[] = mapModules(
  iosModules,
  '../../ios-project/',
  'ios'
).sort((a, b) => a.path.localeCompare(b.path));

export const ALL_PROJECT_FILES: ProjectFile[] = [
  ...ANDROID_PROJECT_FILES,
  ...IOS_PROJECT_FILES,
];
