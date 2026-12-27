export interface DataEntry {
  id: number;
  label: string;
  value: number;
  timestampMillis: number;
}

export interface EntryValidationResult {
  valid: boolean;
  label?: string;
  value?: number;
  labelError: string | null;
  valueError: string | null;
}

export const STORAGE_KEY = 'data-tracker.entries.v1';

export function validateEntryInput(
  labelInput: string,
  valueInput: string,
): EntryValidationResult {
  const trimmedLabel = labelInput.trim();
  const trimmedValue = valueInput.trim();

  const labelError = trimmedLabel.length === 0 ? 'Enter a label.' : null;

  let parsedValue: number | undefined;
  let valueError: string | null = null;

  if (trimmedValue.length === 0) {
    valueError = 'Enter a valid number.';
  } else {
    const candidate = Number(trimmedValue);
    if (!Number.isFinite(candidate)) {
      valueError = 'Enter a valid number.';
    } else {
      parsedValue = Object.is(candidate, -0) ? 0 : candidate;
    }
  }

  if (labelError || valueError || parsedValue === undefined) {
    return { valid: false, labelError, valueError };
  }

  return {
    valid: true,
    label: trimmedLabel,
    value: parsedValue,
    labelError: null,
    valueError: null,
  };
}

export function sortEntriesNewestFirst(entries: DataEntry[]): DataEntry[] {
  return [...entries].sort((a, b) => {
    if (b.timestampMillis !== a.timestampMillis) {
      return b.timestampMillis - a.timestampMillis;
    }
    return b.id - a.id;
  });
}

export function formatNumericValue(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const normalized = Object.is(value, -0) || value === 0 ? 0 : value;
  if (Number.isInteger(normalized)) {
    return normalized.toString();
  }
  const fixed = normalized.toFixed(6).replace(/\.?0+$/, '');
  return fixed === '-0' ? '0' : fixed;
}

function padTwo(n: number): string {
  return n.toString().padStart(2, '0');
}

export function toLocalDateInputValue(timestampMillis: number): string {
  const d = new Date(timestampMillis);
  return `${d.getFullYear()}-${padTwo(d.getMonth() + 1)}-${padTwo(d.getDate())}`;
}

export function toLocalTimeInputValue(timestampMillis: number): string {
  const d = new Date(timestampMillis);
  return `${padTwo(d.getHours())}:${padTwo(d.getMinutes())}`;
}

export function combineDateTimeInputs(
  dateStr: string,
  timeStr: string,
  fallbackMillis: number,
): number {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(timeStr.trim());
  if (!dateMatch || !timeMatch) {
    return fallbackMillis;
  }

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hours = Number(timeMatch[1]);
  const minutes = Number(timeMatch[2]);

  if (month < 1 || month > 12 || day < 1 || day > 31 || hours > 23 || minutes > 59) {
    return fallbackMillis;
  }

  const combined = new Date(year, month - 1, day, hours, minutes, 0, 0);
  if (
    combined.getFullYear() !== year ||
    combined.getMonth() !== month - 1 ||
    combined.getDate() !== day
  ) {
    return fallbackMillis;
  }

  return combined.getTime();
}

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatEntryTimestamp(timestampMillis: number): string {
  const d = new Date(timestampMillis);
  const month = MONTH_SHORT[d.getMonth()];
  return `${month} ${d.getDate()}, ${d.getFullYear()} · ${padTwo(d.getHours())}:${padTwo(d.getMinutes())}`;
}

export function formatDisplayDate(dateStr: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return dateStr;
  const monthIndex = Number(match[2]) - 1;
  if (monthIndex < 0 || monthIndex > 11) return dateStr;
  return `${MONTH_SHORT[monthIndex]} ${Number(match[3])}, ${Number(match[1])}`;
}

export function loadEntriesFromStorage(
  storage: Pick<Storage, 'getItem'> | null,
): DataEntry[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid = parsed.filter((item): item is DataEntry => {
      if (!item || typeof item !== 'object') return false;
      const candidate = item as Record<string, unknown>;
      return (
        typeof candidate.id === 'number' &&
        Number.isFinite(candidate.id) &&
        typeof candidate.label === 'string' &&
        candidate.label.trim().length > 0 &&
        typeof candidate.value === 'number' &&
        Number.isFinite(candidate.value) &&
        typeof candidate.timestampMillis === 'number' &&
        Number.isFinite(candidate.timestampMillis)
      );
    });
    return sortEntriesNewestFirst(valid);
  } catch {
    return [];
  }
}

export function saveEntriesToStorage(
  storage: Pick<Storage, 'setItem'> | null,
  entries: DataEntry[],
): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage quota errors in restricted browser contexts.
  }
}

function nextEntryId(entries: DataEntry[]): number {
  const maxId = entries.reduce((max, entry) => Math.max(max, entry.id), 0);
  return maxId + 1;
}

export function createEntry(
  entries: DataEntry[],
  input: { label: string; value: number; timestampMillis: number },
): { nextEntries: DataEntry[]; created: DataEntry } {
  const created: DataEntry = {
    id: nextEntryId(entries),
    label: input.label.trim(),
    value: Object.is(input.value, -0) ? 0 : input.value,
    timestampMillis: input.timestampMillis,
  };
  return {
    nextEntries: sortEntriesNewestFirst([created, ...entries]),
    created,
  };
}

export function deleteEntryById(
  entries: DataEntry[],
  id: number,
): { nextEntries: DataEntry[]; deleted: DataEntry | null } {
  const target = entries.find((entry) => entry.id === id) ?? null;
  if (!target) {
    return { nextEntries: entries, deleted: null };
  }
  return {
    nextEntries: entries.filter((entry) => entry.id !== id),
    deleted: target,
  };
}

export function restoreEntry(entries: DataEntry[], entry: DataEntry): DataEntry[] {
  const hasIdConflict = entries.some((existing) => existing.id === entry.id);
  const restored = hasIdConflict ? { ...entry, id: nextEntryId(entries) } : entry;
  return sortEntriesNewestFirst([restored, ...entries]);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  return `${kb.toFixed(kb >= 10 ? 0 : 1)} KB`;
}
