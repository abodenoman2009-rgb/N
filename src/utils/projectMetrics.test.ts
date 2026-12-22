import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeProjectFiles,
  buildWifiQrPayload,
  detectProjectLayer,
  filterPermissions,
  filterProjectFiles,
  generateSecurePassphrase,
  isPermissionActiveOnApi,
  validateSsid,
  validateWpa2Passphrase,
  type PermissionEntry,
  type ProjectFile,
} from './projectMetrics';

test('detectProjectLayer classifies Android and iOS project paths accurately', () => {
  assert.equal(detectProjectLayer('app/src/main/java/com/netbridge/network/HotspotController.kt'), 'network');
  assert.equal(detectProjectLayer('app/src/main/java/com/netbridge/security/SecurePasswordGenerator.kt'), 'network');
  assert.equal(detectProjectLayer('app/src/androidTest/java/com/netbridge/NetBridgeIntegrationTest.kt'), 'tests');
  assert.equal(detectProjectLayer('NetBridge/Views/DashboardView.swift'), 'ui');
  assert.equal(detectProjectLayer('NetBridge/Services/NetworkMonitor.swift'), 'service');
  assert.equal(detectProjectLayer('NetBridge/Models/NetBridgeModels.swift'), 'domain');
  assert.equal(detectProjectLayer('NetBridgeTests/NetBridgeTests.swift'), 'tests');
  assert.equal(detectProjectLayer('NetBridgeUITests/NetBridgeUITests.swift'), 'tests');
  assert.equal(detectProjectLayer('NetBridge/Theme/NetBridgeTheme.swift'), 'ui');
  assert.equal(detectProjectLayer('NetBridge/Assets.xcassets/AccentColor.colorset/Contents.json'), 'resources');
  assert.equal(detectProjectLayer('NetBridge/Localizable.xcstrings'), 'resources');
  assert.equal(detectProjectLayer('NetBridge/PrivacyInfo.xcprivacy'), 'gradle');
  assert.equal(detectProjectLayer('project.yml'), 'gradle');
});

test('validateSsid enforces IEEE 802.11 1-32 UTF-8 byte rule including Arabic multibyte strings', () => {
  assert.deepEqual(validateSsid('   '), { valid: false, code: 'ssid_empty', bytes: 0 });
  assert.equal(validateSsid('NetBridge-Host').valid, true);
  const longArabic = 'نقطة_اتصال_سريعة_جداً';
  const result = validateSsid(longArabic);
  assert.equal(result.valid, false);
  assert.equal(result.code, 'ssid_too_long');
  assert.ok((result.bytes ?? 0) > 32);
});

test('validateWpa2Passphrase enforces 8-63 printable ASCII rule', () => {
  assert.equal(validateWpa2Passphrase('1234567').code, 'pass_short');
  assert.equal(validateWpa2Passphrase('a'.repeat(64)).code, 'pass_long');
  assert.equal(validateWpa2Passphrase('كلمةمرور123').code, 'pass_non_ascii');
  assert.equal(validateWpa2Passphrase('NetBridge#2026').valid, true);
});

test('buildWifiQrPayload supports WPA2, WPA3-SAE, and Open with delimiter escaping', () => {
  assert.equal(
    buildWifiQrPayload('Net;Bridge:1', 'p@ss,word\\x', 'WPA'),
    'WIFI:T:WPA;S:Net\\;Bridge\\:1;P:p@ss\\,word\\\\x;;'
  );
  assert.equal(
    buildWifiQrPayload('Fast5G', 'SecurePass99!', 'SAE'),
    'WIFI:T:SAE;S:Fast5G;P:SecurePass99!;;'
  );
  assert.equal(buildWifiQrPayload('GuestWiFi', '', 'nopass'), 'WIFI:T:nopass;S:GuestWiFi;;');
});

test('generateSecurePassphrase creates valid unique CSPRNG passwords', () => {
  const a = generateSecurePassphrase(16, true);
  const b = generateSecurePassphrase(16, true);
  assert.equal(a.length, 16);
  assert.notEqual(a, b);
  assert.equal(validateWpa2Passphrase(a).valid, true);
  assert.equal(generateSecurePassphrase(4).length, 12);
});

test('analyzeProjectFiles and filterProjectFiles support platform filtering', () => {
  const sample: ProjectFile[] = [
    { platform: 'android', path: 'README.md', name: 'README.md', extension: 'md', content: 'Hello\nWorld', lines: 2, bytes: 11, layer: 'docs' },
    { platform: 'android', path: 'app/src/main/java/com/netbridge/network/SpeedMonitor.kt', name: 'SpeedMonitor.kt', extension: 'kt', content: 'class SpeedMonitor', lines: 18, bytes: 320, layer: 'network' },
    { platform: 'ios', path: 'NetBridge/Services/NetworkMonitor.swift', name: 'NetworkMonitor.swift', extension: 'swift', content: 'class NetworkMonitor', lines: 42, bytes: 900, layer: 'service' },
  ];
  const stats = analyzeProjectFiles(sample);
  assert.equal(stats.totalFiles, 3);
  assert.equal(stats.androidFiles, 2);
  assert.equal(stats.iosFiles, 1);
  assert.equal(stats.kotlinLines, 18);
  assert.equal(stats.swiftLines, 42);

  assert.equal(filterProjectFiles(sample, '', 'all', 'ios').length, 1);
  assert.equal(filterProjectFiles(sample, 'SpeedMonitor', 'network', 'android').length, 1);
  assert.equal(filterProjectFiles(sample, 'SpeedMonitor', 'all', 'ios').length, 0);
});

test('filterPermissions handles Android API ranges and access tiers accurately', () => {
  const perms: PermissionEntry[] = [
    { id: 'nearby', name: 'NEARBY_WIFI_DEVICES', tier: 'public', minApi: 33, requiredForHotspot: true, runtimePrompt: true, purposeEn: '', purposeAr: '', limitationEn: '', limitationAr: '', alternativeEn: '', alternativeAr: '' },
    { id: 'loc', name: 'ACCESS_FINE_LOCATION', tier: 'public', minApi: 23, maxApi: 32, requiredForHotspot: true, runtimePrompt: true, purposeEn: '', purposeAr: '', limitationEn: '', limitationAr: '', alternativeEn: '', alternativeAr: '' },
    { id: 'tether', name: 'TETHER_PRIVILEGED', tier: 'privileged', minApi: 24, requiredForHotspot: false, runtimePrompt: false, purposeEn: '', purposeAr: '', limitationEn: '', limitationAr: '', alternativeEn: '', alternativeAr: '' },
  ];
  assert.equal(isPermissionActiveOnApi(perms[0], 35), true);
  assert.equal(isPermissionActiveOnApi(perms[1], 33), false);
  assert.equal(filterPermissions(perms, 'public', 34).map((p) => p.id).join(','), 'nearby');
});
