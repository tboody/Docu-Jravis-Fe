"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Check, Eye, EyeOff, Terminal } from "lucide-react";
import { Button } from "@/components/ui/Button";

const SETTINGS_KEY = "cfa_settings";

export interface AppSettings {
  githubToken: string;
  defaultRepoUrl: string;
}

export function loadSettings(): AppSettings {
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}");
  } catch {
    return { githubToken: "", defaultRepoUrl: "" };
  }
}

export function saveSettings(s: AppSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
}

export default function SettingsPage() {
  const router = useRouter();
  const [githubToken, setGithubToken] = useState("");
  const [defaultRepoUrl, setDefaultRepoUrl] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const s = loadSettings();
    setGithubToken(s.githubToken ?? "");
    setDefaultRepoUrl(s.defaultRepoUrl ?? "");
  }, []);

  function handleSave() {
    saveSettings({ githubToken: githubToken.trim(), defaultRepoUrl: defaultRepoUrl.trim() });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  function handleClear() {
    setGithubToken("");
    setDefaultRepoUrl("");
    saveSettings({ githubToken: "", defaultRepoUrl: "" });
  }

  return (
    <main className="min-h-screen bg-[#0a0a0a] text-white">
      {/* Nav */}
      <nav className="fixed top-0 inset-x-0 z-50 border-b border-[#1e1e1e] bg-[#0a0a0a]/80 backdrop-blur-xl">
        <div className="max-w-2xl mx-auto px-6 h-14 flex items-center justify-between">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <Terminal className="w-4 h-4 text-[#8b5cf6]" />
            <span className="font-semibold text-white">CodeFlowAI</span>
          </button>
          <span className="text-xs text-gray-500 font-mono">Settings</span>
        </div>
      </nav>

      <div className="max-w-2xl mx-auto px-6 pt-28 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="space-y-8"
        >
          <div>
            <h1 className="text-2xl font-bold text-white/90">Settings</h1>
            <p className="text-sm text-gray-500 mt-1">
              Saved locally in your browser — never sent anywhere except when running an analysis.
            </p>
          </div>

          {/* GitHub Token */}
          <section className="space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-white/80">GitHub Token</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Required for private repos and creating PRs. Needs{" "}
                <span className="text-gray-300 font-mono">Contents</span> +{" "}
                <span className="text-gray-300 font-mono">Pull requests</span> permissions.{" "}
                <a
                  href="https://github.com/settings/tokens/new"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#8b5cf6] hover:underline"
                >
                  Create one →
                </a>
              </p>
            </div>
            <div className="relative">
              <input
                type={showToken ? "text" : "password"}
                value={githubToken}
                onChange={(e) => setGithubToken(e.target.value)}
                placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                className="input w-full pr-10"
              />
              <button
                type="button"
                onClick={() => setShowToken((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
              >
                {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {githubToken && (
              <p className="text-xs text-[#00d26a] flex items-center gap-1">
                <Check className="w-3 h-3" /> Token saved — pre-filled on all analyses
              </p>
            )}
          </section>

          {/* Default Repo URL */}
          <section className="space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-white/80">Default Repository URL</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Pre-fills the repo URL field every time you open the analyze page.
              </p>
            </div>
            <input
              type="url"
              value={defaultRepoUrl}
              onChange={(e) => setDefaultRepoUrl(e.target.value)}
              placeholder="https://github.com/your-org/your-repo"
              className="input w-full"
            />
            {defaultRepoUrl && (
              <p className="text-xs text-[#00d26a] flex items-center gap-1">
                <Check className="w-3 h-3" /> Will be pre-filled as default repo
              </p>
            )}
          </section>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-2">
            <Button size="lg" onClick={handleSave}>
              {saved ? (
                <span className="flex items-center gap-2">
                  <Check className="w-4 h-4" /> Saved
                </span>
              ) : (
                "Save Settings"
              )}
            </Button>
            <button
              onClick={handleClear}
              className="text-sm text-gray-500 hover:text-gray-300 transition-colors"
            >
              Clear all
            </button>
          </div>

          {/* Info box */}
          <div className="rounded-xl border border-[#1e1e1e] bg-[#111] p-4 text-xs text-gray-500 space-y-1">
            <p className="text-gray-400 font-medium">Privacy note</p>
            <p>Your token and repo URL are stored only in your browser&apos;s <code className="text-gray-300">localStorage</code>. They are sent to the backend only when you run an analysis — purely to authenticate with GitHub.</p>
          </div>
        </motion.div>
      </div>
    </main>
  );
}
