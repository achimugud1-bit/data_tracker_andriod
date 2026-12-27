import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { AndroidProjectFile } from '../utils/androidProject';
import { copyToClipboard } from '../utils/clipboard';
import { formatBytes } from '../utils/trackerLogic';

interface ProjectFilesViewProps {
  files: AndroidProjectFile[];
  selectedPath: string;
  onSelectPath: (path: string) => void;
}

const GROUPS: AndroidProjectFile['group'][] = [
  'Kotlin Source',
  'Gradle & Build',
  'Resources',
  'Docs & Config',
];

function parentFolderHint(path: string): string {
  const index = path.lastIndexOf('/');
  if (index === -1) return 'root';
  const dir = path.slice(0, index);
  return dir.replace('app/src/main/java/com/example/datatracker', 'datatracker')
    .replace('app/src/main/res/', 'res/');
}

export function ProjectFilesView({
  files,
  selectedPath,
  onSelectPath,
}: ProjectFilesViewProps) {
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const activeFile = useMemo(
    () => files.find((file) => file.path === selectedPath) ?? files[0] ?? null,
    [files, selectedPath],
  );

  const groupedFiles = useMemo(
    () =>
      GROUPS.map((group) => ({
        group,
        items: files.filter((file) => file.group === group),
      })).filter((section) => section.items.length > 0),
    [files],
  );

  async function handleCopy() {
    if (!activeFile) return;
    const ok = await copyToClipboard(activeFile.content);
    if (!ok) return;
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    setCopiedPath(activeFile.path);
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedPath(null);
      copyTimerRef.current = null;
    }, 2000);
  }

  if (!activeFile) {
    return (
      <div className="rounded-2xl border border-[#E5E7EB] bg-white p-10 text-center">
        <p className="text-sm font-semibold text-[#111827]">No project files found</p>
        <p className="mt-1 text-sm text-[#5C6470]">
          Expected Android source files under the android/ directory.
        </p>
      </div>
    );
  }

  const lines = activeFile.content.split('\n');
  const isCopied = copiedPath === activeFile.path;

  return (
    <section aria-label="Android project source files" className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
          Project Files
        </h1>
        <p className="text-sm text-[#5C6470]">
          {files.length} real source files loaded directly from the{' '}
          <code className="font-mono text-[#111827]">android/</code> directory and packaged verbatim on export.
        </p>
      </div>

      {/* Mobile file picker */}
      <div className="lg:hidden">
        <label
          htmlFor="mobile-file-select"
          className="mb-1.5 block text-sm font-medium text-[#111827]"
        >
          Select file
        </label>
        <select
          id="mobile-file-select"
          value={activeFile.path}
          onChange={(event) => onSelectPath(event.target.value)}
          className="min-h-[44px] w-full rounded-lg border border-[#D5D9E0] bg-white px-3 font-mono text-sm text-[#111827] focus-visible:border-[#0F5C6E] focus-visible:outline-2"
        >
          {groupedFiles.map((section) => (
            <optgroup key={section.group} label={section.group}>
              {section.items.map((file) => (
                <option key={file.path} value={file.path}>
                  {file.path}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white lg:grid lg:grid-cols-[290px_minmax(0,1fr)]">
        {/* Desktop file sidebar */}
        <aside
          aria-label="File list"
          className="hidden max-h-[680px] overflow-y-auto border-r border-[#E5E7EB] bg-[#FAFAFC] py-3 lg:block"
        >
          {groupedFiles.map((section, idx) => (
            <div key={section.group} className={idx > 0 ? 'mt-4 pt-3 border-t border-[#E5E7EB]' : ''}>
              <h2 className="px-4 pb-1.5 text-xs font-semibold text-[#5C6470]">
                {section.group}
              </h2>
              <ul className="flex flex-col">
                {section.items.map((file) => {
                  const isActive = file.path === activeFile.path;
                  return (
                    <li key={file.path}>
                      <button
                        type="button"
                        onClick={() => onSelectPath(file.path)}
                        aria-current={isActive ? 'true' : undefined}
                        className={`flex min-h-[44px] w-full flex-col justify-center px-4 py-2 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-inset ${
                          isActive
                            ? 'bg-[#EAF3F5] text-[#0F5C6E]'
                            : 'text-[#111827] hover:bg-[#F1F3F6]'
                        }`}
                      >
                        <span className="truncate font-mono text-[13px] font-medium">
                          {file.name}
                        </span>
                        <span
                          className={`truncate font-mono text-[11px] ${
                            isActive ? 'text-[#0F5C6E]/80' : 'text-[#5C6470]'
                          }`}
                        >
                          {parentFolderHint(file.path)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </aside>

        {/* Code viewer pane */}
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] bg-white px-4 py-3 sm:px-5">
            <div className="min-w-0 flex-1">
              <p className="truncate font-mono text-[13px] font-semibold text-[#111827]">
                {activeFile.path}
              </p>
              <p className="mt-0.5 font-mono text-xs text-[#5C6470] tabular-nums">
                {activeFile.lineCount} lines · {formatBytes(activeFile.byteSize)}
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-[#D5D9E0] bg-white px-3.5 text-sm font-medium text-[#111827] transition-colors duration-150 hover:border-[#0F5C6E] hover:text-[#0F5C6E] focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              {isCopied ? (
                <>
                  <Check className="h-4 w-4 text-[#0F5C6E]" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  Copy file
                </>
              )}
            </button>
          </div>

          <div className="max-h-[620px] overflow-auto bg-[#FAFAFB] p-4 sm:p-5">
            <pre className="font-mono text-[12.5px] leading-relaxed text-[#111827]">
              <code>
                {lines.map((line, index) => (
                  <div key={index} className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-3">
                    <span
                      aria-hidden="true"
                      className="select-none text-right text-[#8A93A0] tabular-nums"
                    >
                      {index + 1}
                    </span>
                    <span className="whitespace-pre">{line.length > 0 ? line : ' '}</span>
                  </div>
                ))}
              </code>
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}
