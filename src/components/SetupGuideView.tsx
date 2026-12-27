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
      aria-label="GitHub Actions, APK build, and Usage Access guide"
      className="mx-auto flex max-w-4xl flex-col gap-8"
    >
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl">
          Build, Install &amp; Usage Access Guide
        </h1>
        <p className="max-w-[65ch] text-[15px] leading-relaxed text-[#5C6470]">
          Sync these updated files to your GitHub repository to build the APK automatically with GitHub Actions, then grant Usage Access on your phone so Android reports real mobile and Wi-Fi internet usage.
        </p>
      </div>

      <div className="divide-y divide-[#E5E7EB] border-y border-[#E5E7EB]">
        <article className="flex flex-col gap-3 py-7">
          <h2 className="text-lg font-semibold text-[#111827]">
            01. Build the APK on GitHub Actions
          </h2>
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[#111827]">
            <li>
              Sync this workspace to your GitHub repository using the GitHub button in AI Studio (the fixed <code className="font-mono">.github/workflows/main.yml</code> is already included).
            </li>
            <li>
              Open the <strong>Actions</strong> tab on GitHub and wait for <strong>Build Android Debug APK</strong> to finish.
            </li>
            <li>
              Under <strong>Artifacts</strong>, download <code className="font-mono">data-tracker-debug-apk</code> and unzip it to get <code className="font-mono">app-debug.apk</code>.
            </li>
          </ol>
        </article>

        <article className="flex flex-col gap-3 py-7">
          <h2 className="text-lg font-semibold text-[#111827]">
            02. Grant Usage Access on Your Phone
          </h2>
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed text-[#111827]">
            <li>
              Install <code className="font-mono">app-debug.apk</code> on your phone and open <strong>Data Tracker</strong>.
            </li>
            <li>
              Tap <strong>Open Usage Access Settings</strong> on the top prompt banner.
            </li>
            <li>
              Find <strong>Data Tracker</strong>, switch <strong>Allow usage tracking</strong> on, and return to the app. Daily totals, billing-cycle progress, and per-app mobile/Wi-Fi usage load immediately.
            </li>
          </ol>
        </article>

        <article className="flex flex-col gap-4 py-7">
          <div className="flex flex-col gap-1.5">
            <h2 className="text-lg font-semibold text-[#111827]">
              03. Optional Local Build &amp; USB Install
            </h2>
            <p className="max-w-[65ch] text-sm leading-relaxed text-[#5C6470]">
              If you prefer compiling from your own computer or installing over USB with <code className="font-mono text-[#111827]">adb</code>:
            </p>
          </div>

          <CommandBlock
            id="gradle-build"
            label="Build debug APK locally"
            copiedId={copiedId}
            onCopy={handleCopy}
            command={`cd android
gradle wrapper --gradle-version 8.11.1
./gradlew assembleDebug`}
          />

          <CommandBlock
            id="adb-install"
            label="Install over USB via adb"
            copiedId={copiedId}
            onCopy={handleCopy}
            command={`adb devices
adb install -r android/app/build/outputs/apk/debug/app-debug.apk`}
          />
        </article>
      </div>
    </section>
  );
}
