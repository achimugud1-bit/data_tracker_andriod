import JSZip from 'jszip';
import androidGitignore from '../../android/.gitignore?raw';

export interface AndroidProjectFile {
  path: string;
  name: string;
  group: 'Kotlin Source' | 'Gradle & Build' | 'Resources' | 'Docs & Config';
  content: string;
  lineCount: number;
  byteSize: number;
}

const rawModules = import.meta.glob('/android/**/*', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function classifyFile(relativePath: string): AndroidProjectFile['group'] {
  if (relativePath.endsWith('.kt')) return 'Kotlin Source';
  if (
    relativePath.endsWith('.kts') ||
    relativePath.endsWith('.toml') ||
    relativePath.endsWith('.properties') ||
    relativePath.endsWith('.pro')
  ) {
    return 'Gradle & Build';
  }
  if (relativePath.includes('/res/') || relativePath.endsWith('AndroidManifest.xml')) {
    return 'Resources';
  }
  return 'Docs & Config';
}

const GROUP_ORDER: Record<AndroidProjectFile['group'], number> = {
  'Kotlin Source': 0,
  'Gradle & Build': 1,
  Resources: 2,
  'Docs & Config': 3,
};

function buildFileRecord(relativePath: string, content: string): AndroidProjectFile {
  const parts = relativePath.split('/');
  const normalized = content.replace(/\r\n/g, '\n');
  const lineCount = normalized.length === 0 ? 0 : normalized.split('\n').length;
  const byteSize = new TextEncoder().encode(normalized).length;
  return {
    path: relativePath,
    name: parts[parts.length - 1],
    group: classifyFile(relativePath),
    content: normalized,
    lineCount,
    byteSize,
  };
}

export function getAndroidProjectFiles(): AndroidProjectFile[] {
  const map = new Map<string, string>();

  for (const [fullPath, content] of Object.entries(rawModules)) {
    const relativePath = fullPath.replace(/^\/android\//, '');
    if (typeof content === 'string') {
      map.set(relativePath, content);
    }
  }

  // Ensure dotfile .gitignore is always bundled even when glob skips dotfiles.
  if (!map.has('.gitignore')) {
    map.set('.gitignore', androidGitignore);
  }

  const files = Array.from(map.entries()).map(([path, content]) =>
    buildFileRecord(path, content),
  );

  return files.sort((a, b) => {
    const groupDiff = GROUP_ORDER[a.group] - GROUP_ORDER[b.group];
    if (groupDiff !== 0) return groupDiff;
    return a.path.localeCompare(b.path);
  });
}

export async function exportAndroidProjectZip(
  files: AndroidProjectFile[],
): Promise<void> {
  const zip = new JSZip();
  const root = zip.folder('data-tracker-android');
  if (!root) {
    throw new Error('Could not initialize ZIP archive.');
  }

  for (const file of files) {
    root.file(file.path, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = 'data-tracker-android.zip';
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
