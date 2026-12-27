import { ArrowRight, Code2, Terminal } from 'lucide-react';
import { AndroidProjectFile } from '../utils/androidProject';
import { formatBytes } from '../utils/trackerLogic';

interface ProjectOverviewPanelProps {
  files: AndroidProjectFile[];
  onInspectFile: (path: string) => void;
  onOpenFiles: () => void;
  onOpenSetup: () => void;
}

const KEY_FILE_PATHS = [
  'app/src/main/java/com/example/datatracker/data/DataUsageRepository.kt',
  'app/src/main/java/com/example/datatracker/ui/DataUsageScreen.kt',
  'app/src/main/java/com/example/datatracker/ui/DataUsageViewModel.kt',
  'app/src/main/AndroidManifest.xml',
];

const PROJECT_SPECS = [
  { label: 'Package ID', value: 'com.example.datatracker', mono: true },
  { label: 'Android Usage APIs', value: 'NetworkStatsManager · TrafficStats fallback', mono: false },
  { label: 'Local Storage', value: 'Room 2.7.0 SQLite (plan settings & snapshots)', mono: false },
  { label: 'Permissions', value: 'PACKAGE_USAGE_STATS · QUERY_ALL_PACKAGES', mono: true },
  { label: 'Build Toolchain', value: 'Gradle 8.11.1 · AGP 8.8.0 · Kotlin 2.1.0 · API 35', mono: false },
];

export function ProjectOverviewPanel({
  files,
  onInspectFile,
  onOpenFiles,
  onOpenSetup,
}: ProjectOverviewPanelProps) {
  const totalBytes = files.reduce((sum, file) => sum + file.byteSize, 0);
  const keyFiles = KEY_FILE_PATHS.map((path) =>
    files.find((file) => file.path === path),
  ).filter((file): file is AndroidProjectFile => file !== undefined);

  return (
    <aside className="flex flex-col gap-6">
      <div className="flex flex-col gap-2.5">
        <p className="font-mono text-xs font-medium text-[#5C6470]">
          Android project · {files.length} files · {formatBytes(totalBytes)}
        </p>
        <h2 className="text-[clamp(1.75rem,2.6vw,2.25rem)] font-bold leading-[1.15] tracking-tight text-[#111827]">
          Mobile &amp; Wi-Fi internet data usage tracker for Android
        </h2>
        <p className="max-w-[62ch] text-[15px] leading-relaxed text-[#5C6470]">
          Reads real cellular and Wi-Fi download/upload bytes via Android’s <code className="font-mono text-[#111827]">NetworkStatsManager</code>, breaks down usage per app and by day, and tracks your monthly data limit offline in Room SQLite. The preview on the left uses sample data because browsers cannot query OS-level traffic stats.
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onOpenFiles}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D5D9E0] bg-white px-4 text-sm font-medium text-[#111827] transition-colors duration-150 hover:border-[#0F5C6E] hover:text-[#0F5C6E] focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <Code2 className="h-4 w-4" aria-hidden="true" />
            Browse project files
          </button>
          <button
            type="button"
            onClick={onOpenSetup}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D5D9E0] bg-white px-4 text-sm font-medium text-[#111827] transition-colors duration-150 hover:border-[#0F5C6E] hover:text-[#0F5C6E] focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <Terminal className="h-4 w-4" aria-hidden="true" />
            GitHub &amp; APK guide
          </button>
        </div>
      </div>

      <div className="border-t border-[#E5E7EB] pt-5">
        <h3 className="mb-2.5 text-sm font-semibold text-[#111827]">
          Project specifications
        </h3>
        <dl className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]">
          {PROJECT_SPECS.map((spec) => (
            <div
              key={spec.label}
              className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
            >
              <dt className="text-sm text-[#5C6470]">{spec.label}</dt>
              <dd
                className={`text-sm font-medium text-[#111827] sm:text-right ${
                  spec.mono ? 'font-mono text-[12.5px]' : ''
                }`}
              >
                {spec.value}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs leading-relaxed text-[#5C6470]">
          After installing the APK, grant <strong>Usage access</strong> to Data Tracker once so Android permits reading historical mobile and Wi-Fi traffic per app.
        </p>
      </div>

      <div className="border-t border-[#E5E7EB] pt-5">
        <h3 className="mb-2.5 text-sm font-semibold text-[#111827]">
          Key source files
        </h3>
        <ul className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]">
          {keyFiles.map((file) => (
            <li key={file.path}>
              <button
                type="button"
                onClick={() => onInspectFile(file.path)}
                className="group flex min-h-[48px] w-full items-center justify-between gap-4 py-2.5 text-left transition-colors duration-150 hover:text-[#0F5C6E] focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                <div className="min-w-0">
                  <p className="truncate font-mono text-[13px] font-medium text-[#111827] group-hover:text-[#0F5C6E]">
                    {file.name}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-[#5C6470] tabular-nums">
                    {file.lineCount} lines · {formatBytes(file.byteSize)}
                  </p>
                </div>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-[#8A93A0] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#0F5C6E]"
                  aria-hidden="true"
                />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
