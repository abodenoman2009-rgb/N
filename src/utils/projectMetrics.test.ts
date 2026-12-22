import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeProjectFiles,
  buildWifiQrPayload,
  detectProjectLayer,
  filterPermissions,
  filterProjectFiles,
  isPermissionActiveOnApi,
  validateSsid,
  validateWpa2Passphrase,
  type PermissionEntry,
  type ProjectFile,
} from './projectMetrics';

test('detectProjectLayer classifies Android Clean Architecture paths accurately', () => {
  assert.equal(detectProjectLayer('app/src/main/java/com/netbridge/network/HotspotController.kt'), 'network');
  assert.equal(detectProjectLayer('app/src/main/java/com/netbridge/ui/screens/DashboardScreen.kt'), 'ui');
  assert.equal(detectProjectLayer('app/src/main/java/com/netbridge/data/local/NetBridgeDatabase.kt'), 'data');
  assert.equal(detectProjectLayer('app/src/main/java/com/netbridge/domain/model/HotspotModels.kt'), 'domain');
  assert.equal(detectProjectLayer('app/src/main/AndroidManifest.xml'), 'resources');
  assert.equal(detectProjectLayer('app/src/test/java/com/netbridge/SpeedMonitorMathTest.kt'), 'tests');
  assert.equal(detectProjectLayer('app/build.gradle.kts'), 'gradle');
  assert.equal(detectProjectLayer('README.md'), 'docs');
});

test('validateSsid enforces IEEE 802.11 1-32 UTF-8 byte rule including Arabic multibyte strings', () => {
  assert.deepEqual(validateSsid('   '), { valid: false, code: 'ssid_empty', bytes: 0 });
  assert.equal(validateSsid('NetBridge-Host').valid, true);
  // Arabic characters are 2 bytes each in UTF-8; 20 Arabic chars = 40 bytes > 32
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

test('buildWifiQrPayload escapes special delimiters correctly', () => {
  assert.equal(
    buildWifiQrPayload('Net;Bridge:1', 'p@ss,word\\x'),
    'WIFI:T:WPA;S:Net\\;Bridge\\:1;P:p@ss\\,word\\\\x;;'
  );
  assert.equal(buildWifiQrPayload('GuestWiFi', '', true), 'WIFI:T:nopass;S:GuestWiFi;;');
});

test('analyzeProjectFiles and filterProjectFiles compute accurate totals and filtering', () => {
  const sample: ProjectFile[] = [
    { path: 'README.md', name: 'README.md', extension: 'md', content: 'Hello\nWorld', lines: 2, bytes: 11, layer: 'docs' },
    { path: 'app/src/main/java/com/netbridge/network/SpeedMonitor.kt', name: 'SpeedMonitor.kt', extension: 'kt', content: 'class SpeedMonitor', lines: 18, bytes: 320, layer: 'network' },
    { path: 'app/src/main/res/values/strings.xml', name: 'strings.xml', extension: 'xml', content: '<resources/>', lines: 1, bytes: 12, layer: 'resources' },
  ];
  const stats = analyzeProjectFiles(sample);
  assert.equal(stats.totalFiles, 3);
  assert.equal(stats.kotlinFiles, 1);
  assert.equal(stats.kotlinLines, 18);
  assert.equal(stats.totalLines, 21);

  assert.equal(filterProjectFiles(sample, 'SpeedMonitor', 'all').length, 1);
  assert.equal(filterProjectFiles(sample, '', 'network').length, 1);
  assert.equal(filterProjectFiles(sample, 'SpeedMonitor', 'docs').length, 0);
});

test('filterPermissions handles Android API ranges and access tiers accurately', () => {
  const perms: PermissionEntry[] = [
    {
      id: 'nearby',
      name: 'NEARBY_WIFI_DEVICES',
      tier: 'public',
      minApi: 33,
      requiredForHotspot: true,
      runtimePrompt: true,
      purposeEn: '', purposeAr: '', limitationEn: '', limitationAr: '', alternativeEn: '', alternativeAr: '',
    },
    {
      id: 'loc',
      name: 'ACCESS_FINE_LOCATION',
      tier: 'public',
      minApi: 23,
      maxApi: 32,
      requiredForHotspot: true,
      runtimePrompt: true,
      purposeEn: '', purposeAr: '', limitationEn: '', limitationAr: '', alternativeEn: '', alternativeAr: '',
    },
    {
      id: 'tether',
      name: 'TETHER_PRIVILEGED',
      tier: 'privileged',
      minApi: 24,
      requiredForHotspot: false,
      runtimePrompt: false,
      purposeEn: '', purposeAr: '', limitationEn: '', limitationAr: '', alternativeEn: '', alternativeAr: '',
    },
  ];
  assert.equal(isPermissionActiveOnApi(perms[0], 35), true);
  assert.equal(isPermissionActiveOnApi(perms[0], 32), false);
  assert.equal(isPermissionActiveOnApi(perms[1], 33), false);
  assert.equal(filterPermissions(perms, 'public', 34).map((p) => p.id).join(','), 'nearby');
  assert.equal(filterPermissions(perms, 'privileged', 'all').length, 1);
});
