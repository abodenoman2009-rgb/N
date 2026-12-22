export type PlatformId = 'android' | 'ios';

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
  platform: PlatformId;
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
  androidFiles: number;
  iosFiles: number;
  kotlinFiles: number;
  kotlinLines: number;
  swiftFiles: number;
  swiftLines: number;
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
  if (
    lower.includes('/src/test/') ||
    lower.includes('/src/androidtest/') ||
    lower.includes('netbridgetests/') ||
    lower.includes('netbridgeuitests/')
  ) {
    return 'tests';
  }
  if (lower.endsWith('.md')) return 'docs';
  if (
    lower.endsWith('.kts') ||
    lower.endsWith('.toml') ||
    lower.endsWith('.properties') ||
    lower.endsWith('.pro') ||
    lower.endsWith('.yml') ||
    lower.endsWith('.entitlements') ||
    lower.endsWith('info.plist') ||
    lower.endsWith('.xcprivacy')
  ) {
    return 'gradle';
  }
  if (
    lower.includes('/res/') ||
    lower.endsWith('androidmanifest.xml') ||
    lower.includes('.lproj/') ||
    lower.includes('.xcassets/') ||
    lower.endsWith('.xcstrings')
  ) {
    return 'resources';
  }
  if (lower.includes('/ui/') || lower.includes('/views/') || lower.includes('/theme/') || lower.endsWith('netbridgeapp.swift')) {
    return 'ui';
  }
  if (lower.includes('/domain/') || lower.includes('/models/')) return 'domain';
  if (lower.includes('/data/')) return 'data';
  if (lower.includes('/network/') || lower.includes('/security/')) return 'network';
  if (lower.includes('/service/') || lower.includes('/services/') || lower.includes('/di/') || lower.endsWith('netbridgeapp.kt')) {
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
  let androidFiles = 0;
  let iosFiles = 0;
  let kotlinFiles = 0;
  let kotlinLines = 0;
  let swiftFiles = 0;
  let swiftLines = 0;
  let xmlFiles = 0;
  let gradleFiles = 0;
  let testFiles = 0;
  let totalBytes = 0;

  for (const file of files) {
    layerCounts[file.layer] += 1;
    totalLines += file.lines;
    totalBytes += file.bytes;
    if (file.platform === 'android') androidFiles += 1;
    if (file.platform === 'ios') iosFiles += 1;
    if (file.extension === 'kt') {
      kotlinFiles += 1;
      kotlinLines += file.lines;
    } else if (file.extension === 'swift') {
      swiftFiles += 1;
      swiftLines += file.lines;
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
    androidFiles,
    iosFiles,
    kotlinFiles,
    kotlinLines,
    swiftFiles,
    swiftLines,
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
  layer: ProjectLayer,
  platform: PlatformId | 'all' = 'all'
): ProjectFile[] {
  const needle = query.trim().toLowerCase();
  return files.filter((file) => {
    if (platform !== 'all' && file.platform !== platform) return false;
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
 * Mirrors Kotlin NetworkConfigValidator.kt and Swift QRCodeManager.swift (IEEE 802.11).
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

export function buildWifiQrPayload(
  ssid: string,
  passphrase: string,
  security: 'WPA' | 'SAE' | 'nopass' = 'WPA'
): string {
  const escapedSsid = escapeWifiField(ssid.trim());
  if (security === 'nopass' || !passphrase) {
    return `WIFI:T:nopass;S:${escapedSsid};;`;
  }
  return `WIFI:T:${security};S:${escapedSsid};P:${escapeWifiField(passphrase)};;`;
}

/**
 * Cryptographically strong WPA2/WPA3 passphrase generator using Web Crypto CSPRNG.
 */
export function generateSecurePassphrase(length = 16, includeSymbols = true): string {
  const clamped = Math.max(12, Math.min(63, length));
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*-_=+';
  const pool = includeSymbols ? upper + lower + digits + symbols : upper + lower + digits;

  const bytes = new Uint32Array(clamped);
  globalThis.crypto.getRandomValues(bytes);

  const chars: string[] = [
    upper[bytes[0] % upper.length],
    lower[bytes[1] % lower.length],
    digits[bytes[2] % digits.length],
  ];
  if (includeSymbols) {
    chars.push(symbols[bytes[3] % symbols.length]);
  }
  for (let i = chars.length; i < clamped; i += 1) {
    chars.push(pool[bytes[i] % pool.length]);
  }
  // Fisher-Yates shuffle
  const shuffle = new Uint32Array(chars.length);
  globalThis.crypto.getRandomValues(shuffle);
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = shuffle[i] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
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
