import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STORAGE_KEY,
  combineDateTimeInputs,
  createEntry,
  deleteEntryById,
  formatBytes,
  formatDisplayDate,
  formatEntryTimestamp,
  formatNumericValue,
  loadEntriesFromStorage,
  restoreEntry,
  saveEntriesToStorage,
  toLocalDateInputValue,
  toLocalTimeInputValue,
  validateEntryInput,
} from './trackerLogic';

test('validateEntryInput rejects blank label and invalid numbers', () => {
  const emptyBoth = validateEntryInput('   ', '');
  assert.equal(emptyBoth.valid, false);
  assert.equal(emptyBoth.labelError, 'Enter a label.');
  assert.equal(emptyBoth.valueError, 'Enter a valid number.');

  const badNum = validateEntryInput('Coffee', 'abc');
  assert.equal(badNum.valid, false);
  assert.equal(badNum.labelError, null);
  assert.equal(badNum.valueError, 'Enter a valid number.');

  const infNum = validateEntryInput('Coffee', 'Infinity');
  assert.equal(infNum.valid, false);
  assert.equal(infNum.valueError, 'Enter a valid number.');
});

test('validateEntryInput accepts trimmed labels, decimals, negatives, and -0', () => {
  const dec = validateEntryInput('  Weight  ', ' 72.5 ');
  assert.equal(dec.valid, true);
  assert.equal(dec.label, 'Weight');
  assert.equal(dec.value, 72.5);

  const neg = validateEntryInput('Temp', '-4.25');
  assert.equal(neg.valid, true);
  assert.equal(neg.value, -4.25);

  const negZero = validateEntryInput('Delta', '-0');
  assert.equal(negZero.valid, true);
  assert.equal(Object.is(negZero.value, 0), true);
});

test('formatNumericValue strips trailing decimal zeros cleanly', () => {
  assert.equal(formatNumericValue(0), '0');
  assert.equal(formatNumericValue(-0), '0');
  assert.equal(formatNumericValue(42), '42');
  assert.equal(formatNumericValue(72.5), '72.5');
  assert.equal(formatNumericValue(-3.125), '-3.125');
  assert.equal(formatNumericValue(1.200000), '1.2');
});

test('date and time input conversion round-trips accurately', () => {
  const localTs = new Date(2026, 11, 27, 9, 45, 0, 0).getTime();
  const dateStr = toLocalDateInputValue(localTs);
  const timeStr = toLocalTimeInputValue(localTs);
  assert.equal(dateStr, '2026-12-27');
  assert.equal(timeStr, '09:45');
  assert.equal(formatDisplayDate(dateStr), 'Dec 27, 2026');
  assert.equal(formatEntryTimestamp(localTs), 'Dec 27, 2026 · 09:45');
  assert.equal(combineDateTimeInputs('2026-12-27', '09:45', 0), localTs);
  assert.equal(combineDateTimeInputs('2026-02-31', '09:45', 12345), 12345);
});

test('create, delete, and restore maintain newest-first ordering and preserve original metadata', () => {
  const older = createEntry([], { label: 'Coffee', value: 2, timestampMillis: 1000 });
  const newer = createEntry(older.nextEntries, {
    label: 'Weight',
    value: 71.8,
    timestampMillis: 5000,
  });

  assert.deepEqual(
    newer.nextEntries.map((e) => e.label),
    ['Weight', 'Coffee'],
  );

  const deleted = deleteEntryById(newer.nextEntries, older.created.id);
  assert.equal(deleted.deleted?.label, 'Coffee');
  assert.equal(deleted.nextEntries.length, 1);

  const restored = restoreEntry(deleted.nextEntries, deleted.deleted!);
  assert.equal(restored.length, 2);
  assert.equal(restored[1].label, 'Coffee');
  assert.equal(restored[1].value, 2);
  assert.equal(restored[1].timestampMillis, 1000);
});

test('storage helpers load, save, and ignore corrupt payloads', () => {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };

  saveEntriesToStorage(mockStorage, [
    { id: 1, label: 'Mileage', value: 120, timestampMillis: 100 },
    { id: 2, label: 'Water', value: 1.5, timestampMillis: 200 },
  ]);

  const loaded = loadEntriesFromStorage(mockStorage);
  assert.deepEqual(
    loaded.map((e) => e.id),
    [2, 1],
  );

  store.set(STORAGE_KEY, '{not valid json');
  assert.deepEqual(loadEntriesFromStorage(mockStorage), []);
});

test('formatBytes formats small and kilobyte sizes clearly', () => {
  assert.equal(formatBytes(480), '480 B');
  assert.equal(formatBytes(1536), '1.5 KB');
  assert.equal(formatBytes(14336), '14 KB');
});
