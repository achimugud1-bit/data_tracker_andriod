export type NetworkFilter = 'mobile' | 'wifi' | 'all';
export type TimeRange = 'today' | 'week' | 'cycle';

export interface PlanSettings {
  monthlyLimitGb: number;
  cycleStartDay: number;
  warningPercent: number;
}

export interface ByteTotals {
  rxBytes: number;
  txBytes: number;
}

export interface AppUsageItem {
  id: string;
  appName: string;
  rxBytes: number;
  txBytes: number;
}

export interface DailyUsageItem {
  dateKey: string;
  label: string;
  rxBytes: number;
  txBytes: number;
}

export interface UsageReport {
  hasUsageAccess: boolean;
  totals: ByteTotals;
  appBreakdown: AppUsageItem[];
  dailyBreakdown: DailyUsageItem[];
}

export interface PlanValidationResult {
  valid: boolean;
  settings?: PlanSettings;
  error: string | null;
}

export interface LimitStatus {
  ratio: number;
  percent: number;
  state: 'normal' | 'warning' | 'over';
  message: string;
}

const BYTES_PER_KB = 1024;
const BYTES_PER_MB = 1024 * 1024;
const BYTES_PER_GB = 1024 * 1024 * 1024;

export const PLAN_SETTINGS_STORAGE_KEY = 'data-tracker.plan-settings.v1';

export const DEFAULT_PLAN_SETTINGS: PlanSettings = {
  monthlyLimitGb: 10,
  cycleStartDay: 1,
  warningPercent: 80,
};

export function formatBytes(bytes: number): string {
  const safe = Math.max(0, Number.isFinite(bytes) ? bytes : 0);
  if (safe >= BYTES_PER_GB) {
    return `${(safe / BYTES_PER_GB).toFixed(2)} GB`;
  }
  if (safe >= 100 * BYTES_PER_MB) {
    return `${Math.round(safe / BYTES_PER_MB)} MB`;
  }
  if (safe >= BYTES_PER_MB) {
    return `${(safe / BYTES_PER_MB).toFixed(1)} MB`;
  }
  if (safe >= BYTES_PER_KB) {
    return `${Math.round(safe / BYTES_PER_KB)} KB`;
  }
  return `${Math.round(safe)} B`;
}

export function gbToBytes(gb: number): number {
  return Math.max(0, gb) * BYTES_PER_GB;
}

export function formatGb(gb: number): string {
  return Number.isInteger(gb) ? `${gb} GB` : `${gb.toFixed(1)} GB`;
}

export function validatePlanSettings(
  limitInput: string,
  cycleDayInput: string,
  warningInput: string,
): PlanValidationResult {
  const limit = Number(limitInput.trim());
  const cycleDay = Number(cycleDayInput.trim());
  const warning = Number(warningInput.trim());

  if (!limitInput.trim() || !Number.isFinite(limit) || limit <= 0 || limit > 10000) {
    return { valid: false, error: 'Enter a valid data limit in GB.' };
  }
  if (
    !cycleDayInput.trim() ||
    !Number.isInteger(cycleDay) ||
    cycleDay < 1 ||
    cycleDay > 28
  ) {
    return { valid: false, error: 'Cycle start day must be between 1 and 28.' };
  }
  if (
    !warningInput.trim() ||
    !Number.isInteger(warning) ||
    warning < 10 ||
    warning > 100
  ) {
    return { valid: false, error: 'Warning threshold must be between 10 and 100%.' };
  }

  return {
    valid: true,
    error: null,
    settings: {
      monthlyLimitGb: Math.round(limit * 10) / 10,
      cycleStartDay: cycleDay,
      warningPercent: warning,
    },
  };
}

export function evaluateLimitStatus(
  usedBytes: number,
  settings: PlanSettings,
): LimitStatus {
  const limitBytes = Math.max(1, gbToBytes(settings.monthlyLimitGb));
  const safeUsed = Math.max(0, usedBytes);
  const ratio = safeUsed / limitBytes;
  const percent = Math.round(ratio * 100);

  if (safeUsed > limitBytes) {
    return {
      ratio: 1,
      percent,
      state: 'over',
      message: `Over limit by ${formatBytes(safeUsed - limitBytes)}`,
    };
  }
  if (percent >= settings.warningPercent) {
    return {
      ratio: Math.min(1, ratio),
      percent,
      state: 'warning',
      message: `Warning · ${percent}% of ${formatGb(settings.monthlyLimitGb)} limit`,
    };
  }
  return {
    ratio: Math.min(1, ratio),
    percent,
    state: 'normal',
    message: `${percent}% of ${formatGb(settings.monthlyLimitGb)} limit · Day ${settings.cycleStartDay} cycle`,
  };
}

export function loadPlanSettingsFromStorage(
  storage: Pick<Storage, 'getItem'> | null,
): PlanSettings {
  if (!storage) return DEFAULT_PLAN_SETTINGS;
  try {
    const raw = storage.getItem(PLAN_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_PLAN_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<PlanSettings>;
    const validation = validatePlanSettings(
      String(parsed.monthlyLimitGb ?? ''),
      String(parsed.cycleStartDay ?? ''),
      String(parsed.warningPercent ?? ''),
    );
    return validation.valid && validation.settings
      ? validation.settings
      : DEFAULT_PLAN_SETTINGS;
  } catch {
    return DEFAULT_PLAN_SETTINGS;
  }
}

export function savePlanSettingsToStorage(
  storage: Pick<Storage, 'setItem'> | null,
  settings: PlanSettings,
): void {
  if (!storage) return;
  try {
    storage.setItem(PLAN_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors.
  }
}

interface AppSeed {
  id: string;
  appName: string;
  mobileTodayMb: [number, number];
  wifiTodayMb: [number, number];
}

const APP_SEEDS: AppSeed[] = [
  { id: 'youtube', appName: 'YouTube', mobileTodayMb: [210, 14], wifiTodayMb: [920, 42] },
  { id: 'chrome', appName: 'Chrome', mobileTodayMb: [95, 18], wifiTodayMb: [310, 48] },
  { id: 'instagram', appName: 'Instagram', mobileTodayMb: [128, 22], wifiTodayMb: [280, 35] },
  { id: 'whatsapp', appName: 'WhatsApp', mobileTodayMb: [42, 31], wifiTodayMb: [88, 54] },
  { id: 'maps', appName: 'Google Maps', mobileTodayMb: [58, 12], wifiTodayMb: [24, 6] },
  { id: 'spotify', appName: 'Spotify', mobileTodayMb: [64, 4], wifiTodayMb: [145, 9] },
  { id: 'hotspot', appName: 'Hotspot & tethering', mobileTodayMb: [85, 19], wifiTodayMb: [0, 0] },
  { id: 'android', appName: 'Android System', mobileTodayMb: [18, 9], wifiTodayMb: [62, 24] },
];

const DAILY_MULTIPLIERS = [1.0, 0.86, 1.32, 0.74, 1.18, 0.95, 1.41];
const RANGE_MULTIPLIER: Record<TimeRange, number> = {
  today: 1,
  week: 6.4,
  cycle: 11.8,
};

function mbToBytes(mb: number): number {
  return Math.round(mb * BYTES_PER_MB);
}

function selectPair(seed: AppSeed, filter: NetworkFilter): [number, number] {
  if (filter === 'mobile') return seed.mobileTodayMb;
  if (filter === 'wifi') return seed.wifiTodayMb;
  return [
    seed.mobileTodayMb[0] + seed.wifiTodayMb[0],
    seed.mobileTodayMb[1] + seed.wifiTodayMb[1],
  ];
}

export function buildSampleUsageReport(
  filter: NetworkFilter,
  range: TimeRange,
  hasUsageAccess: boolean,
): UsageReport {
  const mult = RANGE_MULTIPLIER[range];

  if (!hasUsageAccess) {
    // Mirrors Android TrafficStats fallback (totals since last reboot, no per-app history).
    let rx = 0;
    let tx = 0;
    for (const seed of APP_SEEDS) {
      const [mRx, mTx] = selectPair(seed, filter);
      rx += mbToBytes(mRx * 0.65);
      tx += mbToBytes(mTx * 0.65);
    }
    return {
      hasUsageAccess: false,
      totals: { rxBytes: rx, txBytes: tx },
      appBreakdown: [],
      dailyBreakdown: [],
    };
  }

  const appBreakdown: AppUsageItem[] = APP_SEEDS.map((seed) => {
    const [baseRx, baseTx] = selectPair(seed, filter);
    return {
      id: seed.id,
      appName: seed.appName,
      rxBytes: mbToBytes(baseRx * mult),
      txBytes: mbToBytes(baseTx * mult),
    };
  })
    .filter((item) => item.rxBytes + item.txBytes > 0)
    .sort((a, b) => b.rxBytes + b.txBytes - (a.rxBytes + a.txBytes));

  const totals = appBreakdown.reduce<ByteTotals>(
    (acc, item) => ({
      rxBytes: acc.rxBytes + item.rxBytes,
      txBytes: acc.txBytes + item.txBytes,
    }),
    { rxBytes: 0, txBytes: 0 },
  );

  const dailyBaseRx = APP_SEEDS.reduce((sum, s) => sum + selectPair(s, filter)[0], 0);
  const dailyBaseTx = APP_SEEDS.reduce((sum, s) => sum + selectPair(s, filter)[1], 0);
  const dayCount = range === 'today' ? 1 : range === 'week' ? 7 : 7;
  const labels = ['Today', 'Yesterday', '2 days ago', '3 days ago', '4 days ago', '5 days ago', '6 days ago'];

  const dailyBreakdown: DailyUsageItem[] = Array.from({ length: dayCount }, (_, i) => {
    const factor = DAILY_MULTIPLIERS[i % DAILY_MULTIPLIERS.length];
    return {
      dateKey: `day-${i}`,
      label: labels[i],
      rxBytes: mbToBytes(dailyBaseRx * factor),
      txBytes: mbToBytes(dailyBaseTx * factor),
    };
  });

  return {
    hasUsageAccess: true,
    totals,
    appBreakdown,
    dailyBreakdown,
  };
}
