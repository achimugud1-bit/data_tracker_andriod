import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { copyToClipboard } from '../utils/clipboard';

interface CommandBlockProps {
  id: string;
  label: string;
  command: string;
  copiedId: string | null;
  onCopy: (id: string, text: string) => void;
}

function CommandBlock({ id, label, command, copiedId, onCopy }: CommandBlockProps) {
  const isCopied = copiedId === id;
  return (
    <div className="overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#FAFAFB]">
      <div className="flex items-center justify-between gap-3 border-b border-[#E5E7EB] bg-white px-4 py-2">
        <span className="text-xs font-medium text-[#5C6470]">{label}</span>
        <button
          type="button"
          onClick={() => onCopy(id, command)}
          aria-label={`Copy ${label}`}
          className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium text-[#111827] transition-colors hover:bg-[#F1F3F6] focus-visible:outline-2"
        >
          {isCopied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#0F5C6E]" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[12.5px] leading-relaxed text-[#111827]">
        <code>{command}</code>
      </pre>
    </div>
  );
}

export function SetupGuideView() {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  async function handleCopy(id: string, text: string) {
    const ok = await copyToClipboard(text);
    if (!ok) return;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    setCopiedId(id);
    timerRef.current = window.setTimeout(() => {
      setCopiedId(null);
      timerRef.current = null;
    }, 2000);
  }

  return (
    <section
      aria-label="Setup, GitHub, and APK sideload guide"
      className="mx-auto flex max-w-4xl flex-col gap-8"
    >
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
          GitHub, Build &amp; Sideload Guide
        </h1>
        <p className="max-w-[65ch] text-[15px] leading-relaxed text-[#5C6470]">
          Follow these steps to push the Android project to your own GitHub repository, compile the debug APK, and install it on your phone.
        </p>
      </div>

      <div className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]">
        <article className="flex flex-col gap-4 py-7">
          <div className="flex flex-col gap-1.5">
            <h2 className="text-lg font-semibold text-[#111827]">
              01. Push to GitHub
            </h2>
            <p className="max-w-[65ch] text-sm leading-relaxed text-[#5C6470]">
              This workspace cannot authenticate to GitHub or create repositories on your behalf. After downloading and unzipping <code className="font-mono text-[#111827]">data-tracker-android.zip</code>, run one of the options below inside the unzipped folder (or use the AI Studio GitHub button in chat to sync the full workspace).
            </p>
          </div>

          <CommandBlock
            id="gh-cli"
            label="Option A · GitHub CLI (requires gh auth login)"
            copiedId={copiedId}
            onCopy={handleCopy}
            command={`cd data-tracker-android
git init
git add .
git commit -m "Initial commit: Data Tracker Android app"
git branch -M main
gh repo create data-tracker-android --private --source=. --remote=origin --push`}
          />

          <CommandBlock
            id="git-remote"
            label="Option B · Standard Git (requires SSH key or Personal Access Token)"
            copiedId={copiedId}
            onCopy={handleCopy}
            command={`cd data-tracker-android
git init
git add .
git commit -m "Initial commit: Data Tracker Android app"
git branch -M main
git remote add origin https://github.com/<your-username>/data-tracker-android.git
git push -u origin main`}
          />
        </article>

        <article className="flex flex-col gap-3 py-7">
          <h2 className="text-lg font-semibold text-[#111827]">
            02. Open in Android Studio
          </h2>
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[#111827]">
            <li>
              Unzip <code className="font-mono">data-tracker-android.zip</code> and launch Android Studio (Ladybug or newer).
            </li>
            <li>
              Choose <strong>File → Open…</strong> and select the <code className="font-mono">data-tracker-android</code> folder containing <code className="font-mono">settings.gradle.kts</code>.
            </li>
            <li>
              Wait for Gradle Sync to finish. Because <code className="font-mono">gradle/wrapper/gradle-wrapper.properties</code> targets Gradle 8.11.1 without a synthetic wrapper JAR, Android Studio automatically downloads and configures the wrapper during sync.
            </li>
          </ol>
        </article>

        <article className="flex flex-col gap-4 py-7">
          <div className="flex flex-col gap-1.5">
            <h2 className="text-lg font-semibold text-[#111827]">
              03. Build the Debug APK
            </h2>
            <p className="max-w-[65ch] text-sm leading-relaxed text-[#5C6470]">
              In Android Studio, select <strong>Build → Build Bundle(s) / APK(s) → Build APK(s)</strong>. The APK is written to <code className="font-mono text-[#111827]">app/build/outputs/apk/debug/app-debug.apk</code>. If you prefer building from the terminal with Gradle installed locally:
            </p>
          </div>

          <CommandBlock
            id="gradle-build"
            label="Terminal · Generate wrapper once, then assemble debug APK"
            copiedId={copiedId}
            onCopy={handleCopy}
            command={`gradle wrapper --gradle-version 8.11.1
./gradlew assembleDebug`}
          />
        </article>

        <article className="flex flex-col gap-4 py-7">
          <div className="flex flex-col gap-1.5">
            <h2 className="text-lg font-semibold text-[#111827]">
              04. Sideload onto Your Android Phone
            </h2>
            <p className="max-w-[65ch] text-sm leading-relaxed text-[#5C6470]">
              Install via USB with <code className="font-mono text-[#111827]">adb</code>, or transfer <code className="font-mono text-[#111827]">app-debug.apk</code> directly to your phone and open it from your Files app (allowing installs from unknown sources for that app when prompted).
            </p>
          </div>

          <CommandBlock
            id="adb-install"
            label="USB install · Requires Developer Options & USB Debugging enabled"
            copiedId={copiedId}
            onCopy={handleCopy}
            command={`adb devices
adb install -r app/build/outputs/apk/debug/app-debug.apk`}
          />
        </article>
      </div>
    </section>
  );
}
