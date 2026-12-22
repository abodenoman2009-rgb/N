export type ProjectLayer =
  | 'all'
  | 'ui'
  | 'domain'
  | 'data'
  | 'network'
  | 'service'
  | 'gradle'
  | 'resources'
  | 'tests'
  | 'docs';

export interface ProjectFile {
  path: string;
  name: string;
  extension: string;
  content: string;
  lines: number;
  bytes: number;
  layer: Exclude<ProjectLayer, 'all'>;
}

export interface ProjectMetrics {
  totalFiles: number;
  totalLines: number;
  kotlinFiles: number;
  kotlinLines: number;
  xmlFiles: number;
  gradleFiles: number;
  testFiles: number;
  totalBytes: number;
  layerCounts: Record<Exclude<ProjectLayer, 'all'>, number>;
}

export type AccessTier = 'public' | 'special' | 'privileged' | 'oem_root';

export interface PermissionEntry {
  id: string;
  name: string;
  tier: AccessTier;
  minApi: number;
  maxApi?: number;
  requiredForHotspot: boolean;
  runtimePrompt: boolean;
  purposeEn: string;
  purposeAr: string;
  limitationEn: string;
  limitationAr: string;
  alternativeEn: string;
  alternativeAr: string;
}

export function detectProjectLayer(path: string): Exclude<ProjectLayer, 'all'> {
  const lower = path.toLowerCase();
  if (lower.includes('/src/test/')) return 'tests';
  if (lower.endsWith('.md')) return 'docs';
  if (lower.endsWith('.kts') || lower.endsWith('.toml') || lower.endsWith('.properties') || lower.endsWith('.pro')) {
    return 'gradle';
  }
  if (lower.includes('/res/') || lower.endsWith('androidmanifest.xml')) return 'resources';
  if (lower.includes('/ui/')) return 'ui';
  if (lower.includes('/domain/')) return 'domain';
  if (lower.includes('/data/')) return 'data';
  if (lower.includes('/network/')) return 'network';
  if (lower.includes('/service/') || lower.includes('/di/') || lower.endsWith('netbridgeapp.kt')) {
    return 'service';
  }
  return 'gradle';
}

export function countLines(text: string): number {
  if (!text) return 0;
  return text.replace(/\r\n/g, '\n').split('\n').length;
}

export function analyzeProjectFiles(files: ProjectFile[]): ProjectMetrics {
  const layerCounts: Record<Exclude<ProjectLayer, 'all'>, number> = {
    ui: 0,
    domain: 0,
    data: 0,
    network: 0,
    service: 0,
    gradle: 0,
    resources: 0,
    tests: 0,
    docs: 0,
  };

  let totalLines = 0;
  let kotlinFiles = 0;
  let kotlinLines = 0;
  let xmlFiles = 0;
  let gradleFiles = 0;
  let testFiles = 0;
  let totalBytes = 0;

  for (const file of files) {
    layerCounts[file.layer] += 1;
    totalLines += file.lines;
    totalBytes += file.bytes;
    if (file.extension === 'kt') {
      kotlinFiles += 1;
      kotlinLines += file.lines;
    } else if (file.extension === 'xml') {
      xmlFiles += 1;
    } else if (file.layer === 'gradle') {
      gradleFiles += 1;
    }
    if (file.layer === 'tests') {
      testFiles += 1;
    }
  }

  return {
    totalFiles: files.length,
    totalLines,
    kotlinFiles,
    kotlinLines,
    xmlFiles,
    gradleFiles,
    testFiles,
    totalBytes,
    layerCounts,
  };
}

export function filterProjectFiles(
  files: ProjectFile[],
  query: string,
  layer: ProjectLayer
): ProjectFile[] {
  const needle = query.trim().toLowerCase();
  return files.filter((file) => {
    if (layer !== 'all' && file.layer !== layer) return false;
    if (!needle) return true;
    return (
      file.path.toLowerCase().includes(needle) ||
      file.name.toLowerCase().includes(needle) ||
      file.content.toLowerCase().includes(needle)
    );
  });
}

export function getUtf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

export interface ValidationOutcome {
  valid: boolean;
  code: 'ok' | 'ssid_empty' | 'ssid_too_long' | 'pass_short' | 'pass_long' | 'pass_non_ascii';
  bytes?: number;
}

/**
 * Mirrors Kotlin NetworkConfigValidator.kt exactly (IEEE 802.11 rules).
 */
export function validateSsid(ssid: string): ValidationOutcome {
  const trimmed = ssid.trim();
  if (!trimmed) {
    return { valid: false, code: 'ssid_empty', bytes: 0 };
  }
  const bytes = getUtf8ByteLength(trimmed);
  if (bytes > 32) {
    return { valid: false, code: 'ssid_too_long', bytes };
  }
  return { valid: true, code: 'ok', bytes };
}

export function validateWpa2Passphrase(passphrase: string): ValidationOutcome {
  if (passphrase.length < 8) {
    return { valid: false, code: 'pass_short' };
  }
  if (passphrase.length > 63) {
    return { valid: false, code: 'pass_long' };
  }
  for (let i = 0; i < passphrase.length; i += 1) {
    const code = passphrase.charCodeAt(i);
    if (code < 0x20 || code > 0x7e) {
      return { valid: false, code: 'pass_non_ascii' };
    }
  }
  return { valid: true, code: 'ok' };
}

function escapeWifiField(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/:/g, '\\:');
}

export function buildWifiQrPayload(ssid: string, passphrase: string, isOpen = false): string {
  const escapedSsid = escapeWifiField(ssid.trim());
  if (isOpen || !passphrase) {
    return `WIFI:T:nopass;S:${escapedSsid};;`;
  }
  return `WIFI:T:WPA;S:${escapedSsid};P:${escapeWifiField(passphrase)};;`;
}

export function isPermissionActiveOnApi(entry: PermissionEntry, apiLevel: number): boolean {
  if (apiLevel < entry.minApi) return false;
  if (entry.maxApi !== undefined && apiLevel > entry.maxApi) return false;
  return true;
}

export function filterPermissions(
  items: PermissionEntry[],
  tier: AccessTier | 'all',
  apiLevel: number | 'all'
): PermissionEntry[] {
  return items.filter((item) => {
    if (tier !== 'all' && item.tier !== tier) return false;
    if (apiLevel !== 'all' && !isPermissionActiveOnApi(item, apiLevel)) return false;
    return true;
  });
}

export function formatByteSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}
