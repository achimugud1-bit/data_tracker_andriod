import { Download } from 'lucide-react';

export type WorkspaceTab = 'preview' | 'files' | 'setup';

interface AppHeaderProps {
  activeTab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  onDownloadZip: () => void;
  isExporting: boolean;
}

const TABS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'preview', label: 'Preview' },
  { id: 'files', label: 'Files' },
  { id: 'setup', label: 'Setup' },
];

export function AppHeader({
  activeTab,
  onTabChange,
  onDownloadZip,
  isExporting,
}: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:gap-8 sm:px-6">
        <span className="shrink-0 whitespace-nowrap font-display text-[15px] font-bold tracking-tight text-[#111827] sm:text-lg">
          Data Tracker
        </span>

        <nav
          role="tablist"
          aria-label="Workspace sections"
          className="flex items-center gap-0.5 sm:gap-6"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onTabChange(tab.id)}
                className={`relative flex min-h-[44px] shrink-0 items-center whitespace-nowrap px-2 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 sm:px-1 sm:text-sm ${
                  isActive
                    ? 'text-[#0F5C6E]'
                    : 'text-[#5C6470] hover:text-[#111827]'
                }`}
              >
                {tab.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-1 bottom-0 h-[2px] rounded-full bg-[#0F5C6E]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onDownloadZip}
          disabled={isExporting}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0F5C6E] px-2.5 text-[13px] font-semibold text-white transition-colors duration-150 hover:bg-[#0B4857] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60 sm:gap-2 sm:px-4 sm:text-sm"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">
            {isExporting ? 'Preparing…' : 'Download ZIP'}
          </span>
          <span className="sm:hidden">{isExporting ? '…' : 'ZIP'}</span>
        </button>
      </div>
    </header>
  );
}
