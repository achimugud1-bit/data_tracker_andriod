import { FormEvent, useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import {
  DataEntry,
  combineDateTimeInputs,
  createEntry,
  deleteEntryById,
  formatEntryTimestamp,
  formatNumericValue,
  loadEntriesFromStorage,
  restoreEntry,
  saveEntriesToStorage,
  toLocalDateInputValue,
  toLocalTimeInputValue,
  validateEntryInput,
} from '../utils/trackerLogic';

interface SnackbarState {
  id: number;
  message: string;
  undoEntry?: DataEntry;
}

export function TrackerPreview() {
  const [entries, setEntries] = useState<DataEntry[]>(() => {
    if (typeof window === 'undefined') return [];
    return loadEntriesFromStorage(window.localStorage);
  });

  const [labelInput, setLabelInput] = useState('');
  const [valueInput, setValueInput] = useState('');
  const [dateInput, setDateInput] = useState(() =>
    toLocalDateInputValue(Date.now()),
  );
  const [timeInput, setTimeInput] = useState(() =>
    toLocalTimeInputValue(Date.now()),
  );
  const [labelError, setLabelError] = useState<string | null>(null);
  const [valueError, setValueError] = useState<string | null>(null);
  const [snackbar, setSnackbar] = useState<SnackbarState | null>(null);

  const labelInputRef = useRef<HTMLInputElement>(null);
  const snackbarTimerRef = useRef<number | null>(null);
  const snackbarSeqRef = useRef(0);

  useEffect(() => {
    saveEntriesToStorage(window.localStorage, entries);
  }, [entries]);

  useEffect(() => {
    return () => {
      if (snackbarTimerRef.current !== null) {
        window.clearTimeout(snackbarTimerRef.current);
      }
    };
  }, []);

  function showSnackbar(message: string, undoEntry?: DataEntry) {
    if (snackbarTimerRef.current !== null) {
      window.clearTimeout(snackbarTimerRef.current);
    }
    snackbarSeqRef.current += 1;
    setSnackbar({ id: snackbarSeqRef.current, message, undoEntry });
    snackbarTimerRef.current = window.setTimeout(() => {
      setSnackbar(null);
      snackbarTimerRef.current = null;
    }, undoEntry ? 5000 : 2800);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validation = validateEntryInput(labelInput, valueInput);
    if (!validation.valid || validation.label === undefined || validation.value === undefined) {
      setLabelError(validation.labelError);
      setValueError(validation.valueError);
      return;
    }

    const now = Date.now();
    const timestampMillis = combineDateTimeInputs(dateInput, timeInput, now);
    const { nextEntries } = createEntry(entries, {
      label: validation.label,
      value: validation.value,
      timestampMillis,
    });

    setEntries(nextEntries);
    setLabelInput('');
    setValueInput('');
    setLabelError(null);
    setValueError(null);
    setDateInput(toLocalDateInputValue(now));
    setTimeInput(toLocalTimeInputValue(now));
    showSnackbar('Entry saved');
    labelInputRef.current?.focus();
  }

  function handleDelete(id: number) {
    const { nextEntries, deleted } = deleteEntryById(entries, id);
    if (!deleted) return;
    setEntries(nextEntries);
    showSnackbar(`Deleted "${deleted.label}"`, deleted);
  }

  function handleUndo() {
    if (!snackbar?.undoEntry) return;
    const entryToRestore = snackbar.undoEntry;
    if (snackbarTimerRef.current !== null) {
      window.clearTimeout(snackbarTimerRef.current);
      snackbarTimerRef.current = null;
    }
    setEntries((current) => restoreEntry(current, entryToRestore));
    setSnackbar(null);
  }

  const countText =
    entries.length === 1
      ? '1 entry · Stored locally'
      : `${entries.length} entries · Stored locally`;

  return (
    <section
      aria-label="Interactive Data Tracker preview"
      className="flex w-full flex-col gap-5"
    >
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 sm:p-6">
        <div className="mb-5 flex items-baseline justify-between gap-4 border-b border-[#E5E7EB] pb-4">
          <h1 className="text-xl font-semibold tracking-tight text-[#111827]">
            Log Entry
          </h1>
          <span className="font-mono text-xs text-[#5C6470] tabular-nums">
            Offline preview
          </span>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="entry-label"
              className="text-sm font-medium text-[#111827]"
            >
              Label
            </label>
            <input
              ref={labelInputRef}
              id="entry-label"
              type="text"
              value={labelInput}
              onChange={(event) => {
                setLabelInput(event.target.value);
                if (labelError) setLabelError(null);
              }}
              placeholder="Coffee, Weight, Mileage"
              autoComplete="off"
              aria-invalid={labelError !== null}
              aria-describedby={labelError ? 'entry-label-error' : undefined}
              className={`min-h-[44px] w-full rounded-lg border bg-white px-3.5 text-[15px] text-[#111827] placeholder:text-[#8A93A0] focus-visible:outline-2 focus-visible:outline-offset-0 ${
                labelError
                  ? 'border-[#B42318] focus-visible:outline-[#B42318]'
                  : 'border-[#D5D9E0] focus-visible:border-[#0F5C6E] focus-visible:outline-[#0F5C6E]'
              }`}
            />
            {labelError && (
              <p
                id="entry-label-error"
                role="alert"
                className="text-xs font-medium text-[#B42318]"
              >
                {labelError}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="entry-value"
              className="text-sm font-medium text-[#111827]"
            >
              Value
            </label>
            <input
              id="entry-value"
              type="text"
              inputMode="decimal"
              value={valueInput}
              onChange={(event) => {
                setValueInput(event.target.value);
                if (valueError) setValueError(null);
              }}
              placeholder="0"
              autoComplete="off"
              aria-invalid={valueError !== null}
              aria-describedby={valueError ? 'entry-value-error' : undefined}
              className={`min-h-[44px] w-full rounded-lg border bg-white px-3.5 font-mono text-[15px] text-[#111827] tabular-nums placeholder:font-sans placeholder:text-[#8A93A0] focus-visible:outline-2 focus-visible:outline-offset-0 ${
                valueError
                  ? 'border-[#B42318] focus-visible:outline-[#B42318]'
                  : 'border-[#D5D9E0] focus-visible:border-[#0F5C6E] focus-visible:outline-[#0F5C6E]'
              }`}
            />
            {valueError && (
              <p
                id="entry-value-error"
                role="alert"
                className="text-xs font-medium text-[#B42318]"
              >
                {valueError}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="entry-date"
                className="text-sm font-medium text-[#111827]"
              >
                Date
              </label>
              <input
                id="entry-date"
                type="date"
                value={dateInput}
                onChange={(event) => setDateInput(event.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-[#D5D9E0] bg-white px-3 font-mono text-sm text-[#111827] tabular-nums focus-visible:border-[#0F5C6E] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#0F5C6E]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="entry-time"
                className="text-sm font-medium text-[#111827]"
              >
                Time
              </label>
              <input
                id="entry-time"
                type="time"
                value={timeInput}
                onChange={(event) => setTimeInput(event.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-[#D5D9E0] bg-white px-3 font-mono text-sm text-[#111827] tabular-nums focus-visible:border-[#0F5C6E] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#0F5C6E]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="mt-1 inline-flex min-h-[48px] w-full items-center justify-center rounded-lg bg-[#0F5C6E] px-4 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#0B4857] focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Save Entry
          </button>
        </form>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-4 px-1">
          <h2 className="text-base font-semibold text-[#111827]">
            Saved entries
          </h2>
          <span className="font-mono text-xs text-[#5C6470] tabular-nums">
            {countText}
          </span>
        </div>

        {entries.length === 0 ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-white px-6 py-10 text-center">
            <p className="text-sm font-semibold text-[#111827]">No entries yet</p>
            <p className="mx-auto mt-1.5 max-w-xs text-sm leading-relaxed text-[#5C6470]">
              Saved entries stay on this device in browser storage, matching the Android app’s offline Room SQLite database.
            </p>
          </div>
        ) : (
          <ul
            aria-label="Saved entries list"
            className="divide-y divide-[#E5E7EB] overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white"
          >
            {entries.map((entry) => (
              <li
                key={entry.id}
                className="flex min-h-[64px] items-center gap-3 py-2.5 pl-5 pr-2 animate-slide-up"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-medium text-[#111827]">
                    {entry.label}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-[#5C6470] tabular-nums">
                    {formatEntryTimestamp(entry.timestampMillis)}
                  </p>
                </div>

                <span className="shrink-0 text-right font-mono text-base font-semibold text-[#111827] tabular-nums">
                  {formatNumericValue(entry.value)}
                </span>

                <button
                  type="button"
                  onClick={() => handleDelete(entry.id)}
                  aria-label={`Delete ${entry.label}`}
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-[#B42318] transition-colors duration-150 hover:bg-[#FEF3F2] focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[#B42318]"
                >
                  <Trash2 className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {snackbar && (
        <div
          key={snackbar.id}
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 items-center justify-between gap-4 rounded-xl bg-[#111827] px-4 py-2 text-sm text-white shadow-lg animate-slide-up sm:left-auto sm:right-6 sm:w-auto sm:min-w-[260px] sm:translate-x-0"
        >
          <span className="truncate font-medium">{snackbar.message}</span>
          {snackbar.undoEntry && (
            <button
              type="button"
              onClick={handleUndo}
              className="min-h-[40px] shrink-0 whitespace-nowrap rounded-md px-2.5 text-sm font-semibold text-[#7AD0E3] transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white"
            >
              Undo
            </button>
          )}
        </div>
      )}
    </section>
  );
}
