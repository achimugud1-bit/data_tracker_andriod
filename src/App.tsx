import { useMemo, useState } from 'react';
import { AppHeader, WorkspaceTab } from './components/AppHeader';
import { ProjectFilesView } from './components/ProjectFilesView';
import { ProjectOverviewPanel } from './components/ProjectOverviewPanel';
import { SetupGuideView } from './components/SetupGuideView';
import { TrackerPreview } from './components/TrackerPreview';
import {
  exportAndroidProjectZip,
  getAndroidProjectFiles,
} from './utils/androidProject';

const DEFAULT_FILE =
  'app/src/main/java/com/example/datatracker/ui/DataUsageScreen.kt';

export default function App() {
  const projectFiles = useMemo(() => getAndroidProjectFiles(), []);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('preview');
  const [selectedFilePath, setSelectedFilePath] = useState(() => {
    const hasDefault = projectFiles.some((file) => file.path === DEFAULT_FILE);
    return hasDefault ? DEFAULT_FILE : (projectFiles[0]?.path ?? '');
  });
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  function handleInspectFile(path: string) {
    setSelectedFilePath(path);
    setActiveTab('files');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleDownloadZip() {
    setExportError(null);
    setIsExporting(true);
    try {
      await exportAndroidProjectZip(projectFiles);
    } catch {
      setExportError('Could not generate the ZIP archive. Please try again.');
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#111827]">
      <AppHeader
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onDownloadZip={handleDownloadZip}
        isExporting={isExporting}
      />

      {exportError && (
        <div
          role="alert"
          className="border-b border-[#FECDCA] bg-[#FEF3F2] px-4 py-2.5 text-center text-sm font-medium text-[#B42318]"
        >
          {exportError}
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {activeTab === 'preview' && (
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,390px)_minmax(0,1fr)] lg:gap-12">
            <TrackerPreview />
            <ProjectOverviewPanel
              files={projectFiles}
              onInspectFile={handleInspectFile}
              onOpenFiles={() => setActiveTab('files')}
              onOpenSetup={() => setActiveTab('setup')}
            />
          </div>
        )}

        {activeTab === 'files' && (
          <ProjectFilesView
            files={projectFiles}
            selectedPath={selectedFilePath}
            onSelectPath={setSelectedFilePath}
          />
        )}

        {activeTab === 'setup' && <SetupGuideView />}
      </main>
    </div>
  );
}
