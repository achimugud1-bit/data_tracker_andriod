import { FormEvent, useMemo, useState } from 'react';
import { Settings2 } from 'lucide-react';
import {
  DEFAULT_PLAN_SETTINGS,
  NetworkFilter,
  PlanSettings,
  TimeRange,
  buildSampleUsageReport,
  evaluateLimitStatus,
  formatBytes,
  loadPlanSettingsFromStorage,
  savePlanSettingsToStorage,
  validatePlanSettings,
} from '../utils/trackerLogic';

const NETWORK_OPTIONS: Array<{ id: NetworkFilter; label: string }> = [
  { id: 'mobile', label: 'Mobile' },
  { id: 'wifi', label: 'Wi-Fi' },
  { id: 'all', label: 'All' },
];

const RANGE_OPTIONS: Array<{ id: TimeRange; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: '7 Days' },
  { id: 'cycle', label: 'Cycle' },
];

export function TrackerPreview() {
  const [networkFilter, setNetworkFilter] = useState<NetworkFilter>('mobile');
  const [timeRange, setTimeRange] = useState<TimeRange>('cycle');
  const [hasUsageAccess, setHasUsageAccess] = useState(true);
  const [planSettings, setPlanSettings] = useState<PlanSettings>(() => {
    if (typeof window === 'undefined') return DEFAULT_PLAN_SETTINGS;
    return loadPlanSettingsFromStorage(window.localStorage);
  });

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [limitInput, setLimitInput] = useState('');
  const [cycleDayInput, setCycleDayInput] = useState('');
  const [warningInput, setWarningInput] = useState('');
  const [settingsError, setSettingsError] = useState<string | null>(null);

  const report = useMemo(
    () => buildSampleUsageReport(networkFilter, timeRange, hasUsageAccess),
    [networkFilter, timeRange, hasUsageAccess],
  );

  const totalBytes = report.totals.rxBytes + report.totals.txBytes;
  const showLimitBar =
    hasUsageAccess && timeRange === 'cycle' && networkFilter !== 'wifi';
  const limitStatus = useMemo(
    () => evaluateLimitStatus(totalBytes, planSettings),
    [totalBytes, planSettings],
  );

  const maxAppBytes = useMemo(
    () =>
      report.appBreakdown.reduce(
        (max, item) => Math.max(max, item.rxBytes + item.txBytes),
        1,
      ),
    [report.appBreakdown],
  );

  const maxDayBytes = useMemo(
    () =>
      report.dailyBreakdown.reduce(
        (max, item) => Math.max(max, item.rxBytes + item.txBytes),
        1,
      ),
    [report.dailyBreakdown],
  );

  function openSettings() {
    setLimitInput(String(planSettings.monthlyLimitGb));
    setCycleDayInput(String(planSettings.cycleStartDay));
    setWarningInput(String(planSettings.warningPercent));
    setSettingsError(null);
    setSettingsOpen(true);
  }

  function handleSaveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validation = validatePlanSettings(
      limitInput,
      cycleDayInput,
      warningInput,
    );
    if (!validation.valid || !validation.settings) {
      setSettingsError(validation.error);
      return;
    }
    setPlanSettings(validation.settings);
    savePlanSettingsToStorage(window.localStorage, validation.settings);
    setSettingsOpen(false);
  }

  const barColorClass =
    limitStatus.state === 'over'
      ? 'bg-[#B42318]'
      : limitStatus.state === 'warning'
        ? 'bg-[#B45309]'
        : 'bg-[#0F5C6E]';

  const statusTextClass =
    limitStatus.state === 'over'
      ? 'text-[#B42318]'
      : limitStatus.state === 'warning'
        ? 'text-[#B45309]'
        : 'text-[#5C6470]';

  const activeNetworkLabel =
    NETWORK_OPTIONS.find((item) => item.id === networkFilter)?.label ?? 'Mobile';
  const activeRangeLabel =
    RANGE_OPTIONS.find((item) => item.id === timeRange)?.label ?? 'Cycle';

  return (
    <section
      aria-label="Interactive Internet Data Tracker preview"
      className="flex w-full flex-col gap-5"
    >
      <div className="flex items-center justify-between gap-3 px-0.5">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-[#111827]">
            Data Usage
          </h1>
          <p className="mt-0.5 text-xs text-[#5C6470]">
            Sample preview · Real stats on Android
          </p>
        </div>
        <button
          type="button"
          onClick={openSettings}
          aria-label="Plan settings"
          className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[#D5D9E0] bg-white text-[#111827] transition-colors hover:border-[#0F5C6E] hover:text-[#0F5C6E] focus-visible:outline-2"
        >
          <Settings2 className="h-[18px] w-[18px]" aria-hidden="true" />
        </button>
      </div>

      {!hasUsageAccess && (
        <div className="rounded-2xl border border-[#CBDCE1] bg-[#EAF3F5] p-4">
          <p className="text-sm font-semibold text-[#083540]">
            Grant Usage Access
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#083540]/90">
            Allow Data Tracker to read network statistics for daily totals and per-app mobile/Wi-Fi usage. Until granted, totals below show traffic since last reboot.
          </p>
          <button
            type="button"
            onClick={() => setHasUsageAccess(true)}
            className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#0F5C6E] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0B4857] focus-visible:outline-2"
          >
            Simulate Granting Access
          </button>
        </div>
      )}

      <div className="flex flex-col gap-2.5">
        <div
          role="group"
          aria-label="Network type filter"
          className="grid grid-cols-3 gap-1 rounded-xl bg-[#ECEFF3] p-1"
        >
          {NETWORK_OPTIONS.map((option) => {
            const active = networkFilter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => setNetworkFilter(option.id)}
                className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors duration-150 focus-visible:outline-2 ${
                  active
                    ? 'bg-white text-[#111827] shadow-sm'
                    : 'text-[#5C6470] hover:text-[#111827]'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div
          role="group"
          aria-label="Time range filter"
          className="grid grid-cols-3 gap-1 rounded-xl bg-[#ECEFF3] p-1"
        >
          {RANGE_OPTIONS.map((option) => {
            const active = timeRange === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => setTimeRange(option.id)}
                className={`min-h-[40px] rounded-lg text-sm font-medium transition-colors duration-150 focus-visible:outline-2 ${
                  active
                    ? 'bg-white text-[#111827] shadow-sm'
                    : 'text-[#5C6470] hover:text-[#111827]'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
        <div className="flex items-baseline justify-between gap-4">
          <span className="text-sm text-[#5C6470]">
            {activeNetworkLabel} · {activeRangeLabel}
          </span>
          <span className="font-mono text-xs text-[#5C6470] tabular-nums">
            {hasUsageAccess ? 'Billing period' : 'Since reboot'}
          </span>
        </div>

        <p
          data-testid="total-usage"
          className="mt-2 font-mono text-[32px] font-bold leading-tight tracking-tight text-[#111827] tabular-nums"
        >
          {formatBytes(totalBytes)}
        </p>

        <div className="mt-4 grid grid-cols-2 gap-4">
          <div>
            <p className="text-xs text-[#5C6470]">Downloaded</p>
            <p className="mt-0.5 font-mono text-base font-semibold text-[#111827] tabular-nums">
              {formatBytes(report.totals.rxBytes)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#5C6470]">Uploaded</p>
            <p className="mt-0.5 font-mono text-base font-semibold text-[#111827] tabular-nums">
              {formatBytes(report.totals.txBytes)}
            </p>
          </div>
        </div>

        {showLimitBar && (
          <div className="mt-4 border-t border-[#E5E7EB] pt-4">
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#ECEFF3]">
              <div
                className={`h-full rounded-full transition-transform duration-200 ${barColorClass}`}
                style={{ width: `${Math.round(limitStatus.ratio * 100)}%` }}
              />
            </div>
            <p
              data-testid="limit-status"
              className={`mt-2 font-mono text-xs font-medium tabular-nums ${statusTextClass}`}
            >
              {limitStatus.message}
            </p>
          </div>
        )}
      </div>

      {hasUsageAccess && (
        <>
          <div className="flex flex-col gap-2.5">
            <div className="flex items-baseline justify-between px-0.5">
              <h2 className="text-sm font-semibold text-[#111827]">
                Per-app usage
              </h2>
              <span className="font-mono text-xs text-[#5C6470] tabular-nums">
                {report.appBreakdown.length} apps
              </span>
            </div>

            <ul
              aria-label="Per-app usage list"
              className="divide-y divide-[#E5E7EB] overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white"
            >
              {report.appBreakdown.slice(0, 5).map((item) => {
                const total = item.rxBytes + item.txBytes;
                const widthPct = Math.max(2, Math.round((total / maxAppBytes) * 100));
                return (
                  <li key={item.id} className="px-4 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-medium text-[#111827]">
                          {item.appName}
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-[#5C6470] tabular-nums">
                          ↓ {formatBytes(item.rxBytes)} · ↑ {formatBytes(item.txBytes)}
                        </p>
                      </div>
                      <span className="shrink-0 font-mono text-sm font-semibold text-[#111827] tabular-nums">
                        {formatBytes(total)}
                      </span>
                    </div>
                    <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[#F1F3F6]">
                      <div
                        className="h-full rounded-full bg-[#0F5C6E]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="flex flex-col gap-2.5">
            <div className="flex items-baseline justify-between px-0.5">
              <h2 className="text-sm font-semibold text-[#111827]">
                Daily breakdown
              </h2>
              <span className="font-mono text-xs text-[#5C6470] tabular-nums">
                {report.dailyBreakdown.length}{' '}
                {report.dailyBreakdown.length === 1 ? 'day' : 'days'}
              </span>
            </div>

            <ul
              aria-label="Daily usage breakdown"
              className="divide-y divide-[#E5E7EB] overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white"
            >
              {report.dailyBreakdown.slice(0, 4).map((item) => {
                const total = item.rxBytes + item.txBytes;
                const widthPct = Math.max(2, Math.round((total / maxDayBytes) * 100));
                return (
                  <li key={item.dateKey} className="px-4 py-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[14px] font-medium text-[#111827]">
                        {item.label}
                      </span>
                      <span className="font-mono text-sm font-semibold text-[#111827] tabular-nums">
                        {formatBytes(total)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[#F1F3F6]">
                      <div
                        className="h-full rounded-full bg-[#0F5C6E]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      )}

      <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-3 px-0.5">
        <span className="text-xs text-[#5C6470]">
          Preview permission state
        </span>
        <button
          type="button"
          onClick={() => setHasUsageAccess((prev) => !prev)}
          className="min-h-[40px] rounded-lg px-2.5 text-xs font-medium text-[#0F5C6E] transition-colors hover:bg-[#EAF3F5] focus-visible:outline-2"
        >
          {hasUsageAccess ? 'Test without Usage Access' : 'Restore Usage Access'}
        </button>
      </div>

      {settingsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="plan-settings-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-xl">
            <h2
              id="plan-settings-title"
              className="text-lg font-semibold text-[#111827]"
            >
              Plan settings
            </h2>
            <form onSubmit={handleSaveSettings} noValidate className="mt-4 flex flex-col gap-3.5">
              <div className="flex flex-col gap-1">
                <label
                  htmlFor="plan-limit"
                  className="text-sm font-medium text-[#111827]"
                >
                  Monthly data limit (GB)
                </label>
                <input
                  id="plan-limit"
                  type="text"
                  inputMode="decimal"
                  value={limitInput}
                  onChange={(e) => {
                    setLimitInput(e.target.value);
                    setSettingsError(null);
                  }}
                  className="min-h-[44px] rounded-lg border border-[#D5D9E0] px-3 font-mono text-sm text-[#111827] tabular-nums focus-visible:border-[#0F5C6E] focus-visible:outline-2"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="plan-cycle-day"
                  className="text-sm font-medium text-[#111827]"
                >
                  Billing cycle start day (1–28)
                </label>
                <input
                  id="plan-cycle-day"
                  type="text"
                  inputMode="numeric"
                  value={cycleDayInput}
                  onChange={(e) => {
                    setCycleDayInput(e.target.value);
                    setSettingsError(null);
                  }}
                  className="min-h-[44px] rounded-lg border border-[#D5D9E0] px-3 font-mono text-sm text-[#111827] tabular-nums focus-visible:border-[#0F5C6E] focus-visible:outline-2"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="plan-warning"
                  className="text-sm font-medium text-[#111827]"
                >
                  Warning threshold (%)
                </label>
                <input
                  id="plan-warning"
                  type="text"
                  inputMode="numeric"
                  value={warningInput}
                  onChange={(e) => {
                    setWarningInput(e.target.value);
                    setSettingsError(null);
                  }}
                  className="min-h-[44px] rounded-lg border border-[#D5D9E0] px-3 font-mono text-sm text-[#111827] tabular-nums focus-visible:border-[#0F5C6E] focus-visible:outline-2"
                />
              </div>

              {settingsError && (
                <p role="alert" className="text-xs font-medium text-[#B42318]">
                  {settingsError}
                </p>
              )}

              <div className="mt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(false)}
                  className="min-h-[44px] rounded-lg border border-[#D5D9E0] px-4 text-sm font-medium text-[#111827] hover:bg-[#F7F8FA] focus-visible:outline-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] rounded-lg bg-[#0F5C6E] px-4 text-sm font-semibold text-white hover:bg-[#0B4857] focus-visible:outline-2"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
