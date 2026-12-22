import { countLines, detectProjectLayer, getUtf8ByteLength, type ProjectFile } from '../utils/projectMetrics';

// Single source of truth: directly bundles every real file inside /android-project/
const rawModules = import.meta.glob('../../android-project/**/*', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const PREFIX = '../../android-project/';

export const ANDROID_PROJECT_FILES: ProjectFile[] = Object.entries(rawModules)
  .map(([fullPath, content]) => {
    const cleanPath = fullPath.startsWith(PREFIX) ? fullPath.slice(PREFIX.length) : fullPath;
    const segments = cleanPath.split('/');
    const name = segments[segments.length - 1] ?? cleanPath;
    const dotIndex = name.lastIndexOf('.');
    const extension = dotIndex >= 0 ? name.slice(dotIndex + 1).toLowerCase() : '';
    const safeContent = typeof content === 'string' ? content : '';

    return {
      path: cleanPath,
      name,
      extension,
      content: safeContent,
      lines: countLines(safeContent),
      bytes: getUtf8ByteLength(safeContent),
      layer: detectProjectLayer(cleanPath),
    };
  })
  .sort((a, b) => a.path.localeCompare(b.path));
