import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PLAN_SETTINGS,
  PLAN_SETTINGS_STORAGE_KEY,
  buildSampleUsageReport,
  evaluateLimitStatus,
  formatBytes,
  formatGb,
  gbToBytes,
  loadPlanSettingsFromStorage,
  savePlanSettingsToStorage,
  validatePlanSettings,
} from './trackerLogic';

test('formatBytes scales cleanly across B, KB, MB, and GB', () => {
  assert.equal(formatBytes(-50), '0 B');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(2048), '2 KB');
  assert.equal(formatBytes(12.4 * 1024 * 1024), '12.4 MB');
  assert.equal(formatBytes(450 * 1024 * 1024), '450 MB');
  assert.equal(formatBytes(2.5 * 1024 * 1024 * 1024), '2.50 GB');
});

test('validatePlanSettings validates limit, cycle day, and warning threshold', () => {
  const ok = validatePlanSettings('15.5', '12', '85');
  assert.equal(ok.valid, true);
  assert.deepEqual(ok.settings, {
    monthlyLimitGb: 15.5,
    cycleStartDay: 12,
    warningPercent: 85,
  });

  assert.equal(validatePlanSettings('0', '1', '80').valid, false);
  assert.equal(validatePlanSettings('10', '29', '80').valid, false);
  assert.equal(validatePlanSettings('10', '1', '5').valid, false);
});

test('evaluateLimitStatus detects normal, warning, and over-limit states', () => {
  const settings = { monthlyLimitGb: 10, cycleStartDay: 1, warningPercent: 80 };

  const normal = evaluateLimitStatus(gbToBytes(4), settings);
  assert.equal(normal.state, 'normal');
  assert.equal(normal.percent, 40);

  const warning = evaluateLimitStatus(gbToBytes(8.5), settings);
  assert.equal(warning.state, 'warning');
  assert.equal(warning.percent, 85);
  assert.match(warning.message, /Warning/);

  const over = evaluateLimitStatus(gbToBytes(11.2), settings);
  assert.equal(over.state, 'over');
  assert.equal(over.ratio, 1);
  assert.match(over.message, /Over limit by 1.20 GB/);
  assert.equal(formatGb(10), '10 GB');
  assert.equal(formatGb(10.5), '10.5 GB');
});

test('plan settings storage persists and falls back cleanly on corrupt JSON', () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };

  savePlanSettingsToStorage(mockStorage, {
    monthlyLimitGb: 20,
    cycleStartDay: 15,
    warningPercent: 75,
  });

  assert.deepEqual(loadPlanSettingsFromStorage(mockStorage), {
    monthlyLimitGb: 20,
    cycleStartDay: 15,
    warningPercent: 75,
  });

  store.set(PLAN_SETTINGS_STORAGE_KEY, '{corrupt');
  assert.deepEqual(loadPlanSettingsFromStorage(mockStorage), DEFAULT_PLAN_SETTINGS);
});

test('buildSampleUsageReport reflects network filter, range, and permission state', () => {
  const mobileCycle = buildSampleUsageReport('mobile', 'cycle', true);
  const wifiCycle = buildSampleUsageReport('wifi', 'cycle', true);
  const allCycle = buildSampleUsageReport('all', 'cycle', true);

  assert.ok(mobileCycle.appBreakdown.length > 0);
  assert.ok(mobileCycle.dailyBreakdown.length === 7);
  assert.ok(
    allCycle.totals.rxBytes + allCycle.totals.txBytes >
      mobileCycle.totals.rxBytes + mobileCycle.totals.txBytes,
  );
  assert.ok(
    allCycle.totals.rxBytes + allCycle.totals.txBytes >
      wifiCycle.totals.rxBytes + wifiCycle.totals.txBytes,
  );

  const denied = buildSampleUsageReport('mobile', 'cycle', false);
  assert.equal(denied.hasUsageAccess, false);
  assert.equal(denied.appBreakdown.length, 0);
  assert.equal(denied.dailyBreakdown.length, 0);
  assert.ok(denied.totals.rxBytes > 0);
});
