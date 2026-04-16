"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Bug,
  FileCode,
  FileText,
  GitCommit,
  MessageSquare,
  Network,
  PenLine,
  RefreshCw,
  Settings,
  ShieldAlert,
  Terminal,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { TerminalStream } from "@/components/ui/TerminalStream";
import { startAnalysis, streamJobProgress } from "@/lib/api";
import { loadSettings } from "@/app/settings/page";
import type { AnalysisMode, ProgressEvent } from "@/types/analysis";

const MODE_META: Record<
  AnalysisMode,
  {
    icon: React.ElementType;
    label: string;
    color: string;
    targetPlaceholder: string;
    targetHelp: string;
    targetLabel: string;
  }
> = {
  security: {
    icon: ShieldAlert,
    label: "Security Scan",
    color: "#f44250",
    targetLabel: "Target",
    targetPlaceholder: "./src/auth  or  .  for entire repo",
    targetHelp: "File path, directory, or . for the whole project",
  },
  impact: {
    icon: Network,
    label: "Impact Analysis",
    color: "#8b5cf6",
    targetLabel: "Target",
    targetPlaceholder: "index.html  or  .  or  fetchRandomHadith",
    targetHelp: "File path, directory (.), or function/symbol name — not line numbers",
  },
  why: {
    icon: GitCommit,
    label: "Why Analysis",
    color: "#3b82f6",
    targetLabel: "Target",
    targetPlaceholder: "src/auth/legacy.py  or  validateSession",
    targetHelp: "Function name, file path, or directory",
  },
  debug: {
    icon: Bug,
    label: "Debug",
    color: "#f59e0b",
    targetLabel: "Bug Description",
    targetPlaceholder: "null pointer in payment processing",
    targetHelp: "Describe the bug you're trying to locate",
  },
  explain: {
    icon: MessageSquare,
    label: "Explain Commit",
    color: "#00d26a",
    targetLabel: "Commit",
    targetPlaceholder: "abc1234  or  HEAD  or  main~5",
    targetHelp: "Commit hash (full or short), branch name, or relative reference",
  },
  update_docs: {
    icon: RefreshCw,
    label: "Update Docs",
    color: "#06b6d4",
    targetLabel: "Documentation Files",
    targetPlaceholder: "all  or  api.md,database.md",
    targetHelp: "Comma-separated .md file names inside documentation/, or 'all'",
  },
  write_docs: {
    icon: PenLine,
    label: "Write Docs",
    color: "#a78bfa",
    targetLabel: "Topics",
    targetPlaceholder: "authentication,payments,webhooks",
    targetHelp: "Comma-separated topics to write new documentation for",
  },
};

const ALL_MODES = Object.keys(MODE_META) as AnalysisMode[];

interface HistoryEntry {
  jobId: string;
  mode: AnalysisMode;
  repoUrl: string;
  timestamp: number;
}

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return new Date(ts).toLocaleDateString();
}

function AnalyzePageInner() {
  const router = useRouter();
  const params = useSearchParams();

  const [repoUrl, setRepoUrl] = useState(params.get("repo_url") ?? "");
  const [mode, setMode] = useState<AnalysisMode>(
    (params.get("mode") as AnalysisMode) ?? "security",
  );
  const [target, setTarget] = useState(".");

  // Debug extra fields
  const [fromDate, setFromDate] = useState("1 month ago");
  const [toDate, setToDate] = useState("today");

  // Explain extra field
  const [question, setQuestion] = useState("");

  // Docs extra fields
  const [customPrompt, setCustomPrompt] = useState("");
  const [docsFolder, setDocsFolder] = useState("documentation");

  // GitHub token (optional, for private repos)
  const [githubToken, setGithubToken] = useState("");
  const [showToken, setShowToken] = useState(false);

  // Load saved settings on mount (pre-fill repo URL + token)
  useEffect(() => {
    const s = loadSettings();
    if (s.githubToken) setGithubToken(s.githubToken);
    if (!params.get("repo_url") && s.defaultRepoUrl) setRepoUrl(s.defaultRepoUrl);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Job state
  const [jobId, setJobId] = useState<string | null>(null);
  const [logLines, setLogLines] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // History (localStorage)
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("cfa_history") ?? "[]");
      setHistory(stored);
    } catch {
      // ignore parse errors
    }
  }, []);

  useEffect(() => {
    if (!isDone || !jobId) return;
    const entry: HistoryEntry = { jobId, mode, repoUrl, timestamp: Date.now() };
    setHistory((prev) => {
      const updated = [entry, ...prev.filter((e) => e.jobId !== jobId)].slice(0, 5);
      localStorage.setItem("cfa_history", JSON.stringify(updated));
      return updated;
    });
  }, [isDone, jobId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reset target to a sensible default when mode changes
  const MODE_DEFAULT_TARGET: Record<AnalysisMode, string> = {
    security: ".",
    impact: ".",
    why: ".",
    debug: "",
    explain: "HEAD",
    update_docs: "all",
    write_docs: "",
  };
  useEffect(() => {
    setTarget(MODE_DEFAULT_TARGET[mode]);
    setQuestion(mode === "explain" ? "What changed in this commit and why?" : "");
    setCustomPrompt("");
    setDocsFolder("documentation");
    setFromDate("1 month ago");
    setToDate("today");
  }, [mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const meta = MODE_META[mode];
  const Icon = meta.icon;

  const handleSubmit = async () => {
    if (!repoUrl.trim()) {
      setError("Please enter a GitHub repository URL.");
      return;
    }

    setError(null);
    setLogLines([]);
    setIsDone(false);
    setIsRunning(true);

    try {
      const options: Record<string, string> = { target };

      if (mode === "debug") {
        options.from_date = fromDate;
        options.to_date = toDate;
        options.bug_description = target;
      }
      if (mode === "explain") {
        options.commit_hash = target;
        options.question = question;
      }
      if (mode === "update_docs") {
        options.docs_files = target;
        if (customPrompt.trim()) options.custom_prompt = customPrompt.trim();
        options.docs_folder = docsFolder.trim() || "documentation";
      }
      if (mode === "write_docs") {
        options.docs_topics = target;
        options.docs_folder = docsFolder.trim() || "documentation";
      }

      // Save token to sessionStorage so the results page can pre-fill Push to GitHub
      if (githubToken.trim()) {
        sessionStorage.setItem("cfa_github_token", githubToken.trim());
      }

      const job = await startAnalysis({
        repo_url: repoUrl.trim(),
        mode,
        options,
        ...(githubToken.trim() ? { github_token: githubToken.trim() } : {}),
      });

      setJobId(job.job_id);

      streamJobProgress(
        job.job_id,
        (evt: ProgressEvent) => {
          if (evt.text) setLogLines((l) => [...l, evt.text!]);
        },
        () => {
          setIsRunning(false);
          setIsDone(true);
        },
      );
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed to start analysis.";
      setError(msg);
      setIsRunning(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#0a0a0a] text-white">
      {/* Nav */}
      <nav className="fixed top-0 inset-x-0 z-50 border-b border-[#1e1e1e] bg-[#0a0a0a]/80 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
          <button
            onClick={() => router.push("/")}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <Terminal className="w-4 h-4 text-[#8b5cf6]" />
            <span className="font-semibold text-white">CodeFlowAI</span>
          </button>
          <div className="flex items-center gap-3">
            <div
              className="text-xs font-mono px-2.5 py-1 rounded-full"
              style={{
                background: `${meta.color}15`,
                color: meta.color,
                border: `1px solid ${meta.color}25`,
              }}
            >
              {meta.label}
            </div>
            <button
              onClick={() => router.push("/settings")}
              className="text-gray-500 hover:text-white transition-colors"
              title="Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-6 pt-24 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* ── Config panel ─────────────────────────────────── */}
          <motion.div
            className="lg:col-span-2 space-y-5"
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
          >
            <div>
              <h1 className="text-xl font-bold text-white/90 mb-1">Configure Analysis</h1>
              <p className="text-sm text-gray-500">
                Point at any public GitHub repo and choose your mode.
              </p>
            </div>

            {/* Mode selector */}
            <div className="space-y-2">
              <label className="text-xs text-gray-500 uppercase tracking-wider">Mode</label>
              <div className="grid grid-cols-1 gap-1">
                {ALL_MODES.map((m) => {
                  const MIcon = MODE_META[m].icon;
                  const active = mode === m;
                  return (
                    <button
                      key={m}
                      onClick={() => setMode(m)}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all text-left ${
                        active
                          ? "bg-[#111] border border-[#8b5cf6]/30 text-white"
                          : "text-gray-500 hover:text-gray-300 hover:bg-white/3"
                      }`}
                    >
                      <MIcon
                        className="w-4 h-4 shrink-0"
                        style={{ color: active ? MODE_META[m].color : undefined }}
                      />
                      <span>{MODE_META[m].label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Repo URL */}
            <Field
              label="Repository URL"
              icon={<FileCode className="w-3.5 h-3.5 text-gray-500" />}
            >
              <input
                type="url"
                placeholder="https://github.com/org/repo"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                className="input"
              />
            </Field>

            {/* GitHub Token (optional, for private repos) */}
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => setShowToken((v) => !v)}
                className="text-xs text-gray-500 hover:text-gray-300 transition-colors flex items-center gap-1"
              >
                <span>{showToken ? "▾" : "▸"}</span>
                Private repo? Add GitHub token
              </button>
              {showToken && (
                <input
                  type="password"
                  placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                  value={githubToken}
                  onChange={(e) => setGithubToken(e.target.value)}
                  className="input"
                />
              )}
            </div>

            {/* Primary target field */}
            <Field label={meta.targetLabel} help={meta.targetHelp}>
              <input
                placeholder={meta.targetPlaceholder}
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="input"
              />
            </Field>

            {/* Debug extra fields */}
            {mode === "debug" && (
              <>
                <Field label="From Date">
                  <input
                    placeholder="2024-01-01 or '1 month ago'"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="input"
                  />
                </Field>
                <Field label="To Date">
                  <input
                    placeholder="today or 2024-01-31"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="input"
                  />
                </Field>
              </>
            )}

            {/* Explain extra field */}
            {mode === "explain" && (
              <Field label="Initial Question">
                <input
                  placeholder="Why was the auth middleware modified?"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  className="input"
                />
              </Field>
            )}

            {/* Update-docs extra field */}
            {mode === "update_docs" && (
              <Field
                label="Custom Prompt (optional)"
                icon={<FileText className="w-3.5 h-3.5 text-gray-500" />}
                help="Override the default documentation update instructions"
              >
                <textarea
                  placeholder="Focus on new API endpoints added in the last sprint…"
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  className="input resize-none"
                  rows={3}
                />
              </Field>
            )}

            {/* Docs folder field (update_docs + write_docs) */}
            {(mode === "update_docs" || mode === "write_docs") && (
              <Field
                label="Docs Folder"
                help="Folder inside the repo where documentation lives (e.g. docs, documentation, wiki)"
              >
                <input
                  placeholder="documentation"
                  value={docsFolder}
                  onChange={(e) => setDocsFolder(e.target.value)}
                  className="input"
                />
              </Field>
            )}

            {error && (
              <p className="text-xs text-[#f44250] bg-[#f44250]/10 border border-[#f44250]/20 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <Button
              size="lg"
              className="w-full"
              loading={isRunning}
              onClick={handleSubmit}
              icon={<Icon className="w-4 h-4" />}
            >
              {isRunning ? "Running…" : `Run ${meta.label}`}
            </Button>

            {/* Recent analyses */}
            {history.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <p className="text-xs text-gray-600 uppercase tracking-wider">Recent</p>
                {history.map((item) => {
                  const ItemIcon = MODE_META[item.mode]?.icon;
                  return (
                    <button
                      key={item.jobId}
                      onClick={() => router.push(`/results/${item.jobId}`)}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-gray-500 hover:text-white hover:bg-white/3 transition-all group"
                    >
                      {ItemIcon && (
                        <ItemIcon
                          className="w-3.5 h-3.5 shrink-0"
                          style={{ color: MODE_META[item.mode]?.color }}
                        />
                      )}
                      <span className="text-xs truncate flex-1 group-hover:text-gray-200">
                        {item.repoUrl.split("/").pop()}
                      </span>
                      <span className="text-[10px] text-gray-700 shrink-0">
                        {timeAgo(item.timestamp)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </motion.div>

          {/* ── Terminal + results ─────────────────────────── */}
          <motion.div
            className="lg:col-span-3 space-y-4"
            initial={{ opacity: 0, x: 16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-400">Live Output</h2>
              {isDone && jobId && (
                <Button
                  size="sm"
                  onClick={() => router.push(`/results/${jobId}`)}
                  icon={<ArrowRight className="w-3.5 h-3.5" />}
                >
                  View Results
                </Button>
              )}
            </div>

            <TerminalStream lines={logLines} isRunning={isRunning} className="h-[520px]" />

            {isDone && !jobId && (
              <p className="text-xs text-[#f44250] text-center">
                Analysis failed. Check terminal output above.
              </p>
            )}
          </motion.div>
        </div>
      </div>

      <style>{`
        .input {
          width: 100%;
          background: #111111;
          border: 1px solid #1e1e1e;
          border-radius: 8px;
          padding: 10px 14px;
          font-size: 13px;
          color: white;
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s;
        }
        .input:focus {
          border-color: rgba(139, 92, 246, 0.5);
          box-shadow: 0 0 0 1px rgba(139, 92, 246, 0.3);
        }
        .input::placeholder { color: #4b5563; }
      `}</style>
    </main>
  );
}

function Field({
  label,
  help,
  icon,
  children,
}: {
  label: string;
  help?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-1.5 text-xs text-gray-400 uppercase tracking-wider">
        {icon}
        {label}
      </label>
      {children}
      {help && <p className="text-[11px] text-gray-600">{help}</p>}
    </div>
  );
}

export default function AnalyzePage() {
  return (
    <Suspense>
      <AnalyzePageInner />
    </Suspense>
  );
}
