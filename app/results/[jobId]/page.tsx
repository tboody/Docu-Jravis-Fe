"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, Download, FileDown, GitPullRequest, RefreshCw, Terminal, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { SecurityResults } from "@/components/results/SecurityResults";
import { ImpactResults } from "@/components/results/ImpactResults";
import { WhyResults } from "@/components/results/WhyResults";
import { ExplainResults } from "@/components/results/ExplainResults";
import { RawResults } from "@/components/results/RawResults";
import { getJob, pushReport } from "@/lib/api";
import { jobToMarkdown } from "@/lib/markdown";
import type {
  ImpactResult,
  Job,
  RawTextResult,
  SecurityResult,
  WhyResult,
  ExplainResult,
} from "@/types/analysis";

function StatusPill({ status }: { status: string }) {
  const cfg = {
    pending: { color: "#6b7280", label: "Pending" },
    cloning: { color: "#3b82f6", label: "Cloning" },
    running: { color: "#f59e0b", label: "Running" },
    completed: { color: "#00d26a", label: "Completed" },
    failed: { color: "#f44250", label: "Failed" },
  }[status] ?? { color: "#6b7280", label: status };

  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full"
      style={{ background: `${cfg.color}15`, color: cfg.color, border: `1px solid ${cfg.color}25` }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full"
        style={{ background: cfg.color, boxShadow: status === "running" ? `0 0 6px ${cfg.color}` : undefined }}
      />
      {cfg.label}
    </span>
  );
}

export default function ResultsPage({ params }: { params: Promise<{ jobId: string }> }) {
  const router = useRouter();
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"results" | "html">("results");
  const [jobId, setJobId] = useState<string | null>(null);

  // Push to GitHub modal state
  const [showPushModal, setShowPushModal] = useState(false);
  const [githubToken, setGithubToken] = useState("");
  const [isPushing, setIsPushing] = useState(false);

  // Pre-fill token from sessionStorage (set on analyze page)
  useEffect(() => {
    const saved = sessionStorage.getItem("cfa_github_token");
    if (saved) setGithubToken(saved);
  }, []);
  const [pushError, setPushError] = useState<string | null>(null);
  const [pushSuccess, setPushSuccess] = useState<string | null>(null);

  useEffect(() => {
    params.then(({ jobId: id }) => {
      setJobId(id);
      fetchJob(id);
    });
  }, [params]);

  const fetchJob = async (id: string) => {
    setLoading(true);
    try {
      const j = await getJob(id);
      setJob(j);
    } catch {
      // job not found
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!job?.result) return;
    const r = job.result as unknown as Record<string, unknown>;
    if (r.raw_html) {
      const blob = new Blob([r.raw_html as string], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `codeflowai-${job.mode}-report.html`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const handleExportMarkdown = () => {
    if (!job) return;
    const md = jobToMarkdown(job);
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `codeflowai-${job.mode}-report.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePush = async () => {
    if (!job || !jobId || !githubToken.trim()) return;
    setIsPushing(true);
    setPushError(null);
    try {
      const md = jobToMarkdown(job);
      const result = await pushReport(jobId, githubToken.trim(), md);
      setPushSuccess(result.pr_url);
    } catch (e) {
      setPushError(e instanceof Error ? e.message : "Failed to push report");
    } finally {
      setIsPushing(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-10 h-10 rounded-full border-2 border-[#8b5cf6]/30 border-t-[#8b5cf6] animate-spin mx-auto" />
          <p className="text-gray-500 text-sm">Loading results…</p>
        </div>
      </main>
    );
  }

  if (!job) {
    return (
      <main className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-gray-400">Job not found.</p>
          <Button onClick={() => router.push("/analyze")} icon={<ArrowLeft className="w-4 h-4" />}>
            Start New Analysis
          </Button>
        </div>
      </main>
    );
  }

  const rawHtml = (job.result as unknown as Record<string, unknown>)?.raw_html as string | undefined;
  const hasStructured = job.result && job.mode !== "debug" && !(job.result as unknown as Record<string,unknown>).output;

  return (
    <main className="min-h-screen bg-[#0a0a0a] text-white">
      {/* Nav */}
      <nav className="fixed top-0 inset-x-0 z-50 border-b border-[#1e1e1e] bg-[#0a0a0a]/80 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
          <button
            onClick={() => router.push("/analyze")}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <Terminal className="w-4 h-4 text-[#8b5cf6]" />
            <span className="font-semibold text-white">CodeFlowAI</span>
          </button>
          <div className="flex items-center gap-3">
            <StatusPill status={job.status} />
            {jobId && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => fetchJob(jobId)}
                icon={<RefreshCw className="w-3.5 h-3.5" />}
              >
                Refresh
              </Button>
            )}
            {job?.result && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleExportMarkdown}
                icon={<FileDown className="w-3.5 h-3.5" />}
              >
                Export .md
              </Button>
            )}
            {rawHtml && (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleDownload}
                icon={<Download className="w-3.5 h-3.5" />}
              >
                Download HTML
              </Button>
            )}
            {job?.result && job.mode !== "write_docs" && job.status === "completed" && (
              <Button
                size="sm"
                onClick={() => { setPushSuccess(null); setPushError(null); setShowPushModal(true); }}
                icon={<GitPullRequest className="w-3.5 h-3.5" />}
              >
                Push to GitHub
              </Button>
            )}
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-6 pt-24 pb-16 space-y-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-1"
        >
          <p className="text-xs text-gray-500 font-mono">{job.repo_url}</p>
          <h1 className="text-2xl font-bold capitalize">{job.mode} Analysis Results</h1>
        </motion.div>

        {/* Error state */}
        {job.status === "failed" && (
          <div className="rounded-xl border border-[#f44250]/20 bg-[#f44250]/5 p-5">
            <p className="text-sm text-[#f44250] font-medium mb-1">Analysis Failed</p>
            <p className="text-xs text-gray-400">{job.error ?? "Unknown error"}</p>
          </div>
        )}

        {/* Tab switcher (when both structured + HTML are available) */}
        {hasStructured && rawHtml && (
          <div className="flex items-center gap-1 border-b border-[#1e1e1e]">
            {(["results", "html"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 text-sm font-medium capitalize transition-all border-b-2 ${
                  activeTab === tab
                    ? "border-[#8b5cf6] text-white"
                    : "border-transparent text-gray-500 hover:text-gray-300"
                }`}
              >
                {tab === "html" ? "Raw HTML Report" : "Structured Results"}
              </button>
            ))}
          </div>
        )}

        {/* Results content */}
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          {job.status === "completed" && job.result ? (
            activeTab === "html" && rawHtml ? (
              <div
                className="rounded-xl border border-[#1e1e1e] overflow-hidden"
                style={{ height: "80vh" }}
              >
                <iframe
                  srcDoc={rawHtml}
                  className="w-full h-full bg-[#282c34]"
                  title="HTML Report"
                  sandbox="allow-same-origin"
                />
              </div>
            ) : job.mode === "security" ? (
              <SecurityResults result={job.result as SecurityResult} />
            ) : job.mode === "impact" ? (
              <ImpactResults result={job.result as ImpactResult} />
            ) : job.mode === "why" ? (
              <WhyResults result={job.result as WhyResult} />
            ) : job.mode === "explain" ? (
              <ExplainResults result={job.result as ExplainResult} />
            ) : (
              <RawResults result={job.result as RawTextResult} mode={job.mode} />
            )
          ) : (
            job.status !== "failed" && (
              <div className="text-center py-16 text-gray-600">
                <div className="w-8 h-8 rounded-full border-2 border-current border-t-transparent animate-spin mx-auto mb-4 opacity-40" />
                <p>Analysis in progress…</p>
              </div>
            )
          )}
        </motion.div>
      </div>

      {/* Push to GitHub Modal */}
      {showPushModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.15 }}
            className="bg-[#111] border border-[#1e1e1e] rounded-xl p-6 w-full max-w-md mx-4 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold flex items-center gap-2">
                <GitPullRequest className="w-4 h-4 text-[#8b5cf6]" />
                Push Report to GitHub
              </h2>
              <button
                onClick={() => setShowPushModal(false)}
                className="text-gray-600 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-gray-400">
              Your report will be saved as a markdown file in <code className="text-[#8b5cf6] text-xs bg-[#8b5cf6]/10 px-1.5 py-0.5 rounded">docs/</code> and a pull request will be opened.
            </p>

            {!pushSuccess ? (
              <>
                <div className="space-y-1.5">
                  <label className="text-xs text-gray-500 uppercase tracking-wider">
                    GitHub Personal Access Token
                  </label>
                  <input
                    type="password"
                    value={githubToken}
                    onChange={(e) => setGithubToken(e.target.value)}
                    placeholder="ghp_..."
                    className="w-full bg-[#0a0a0a] border border-[#1e1e1e] rounded-lg px-3 py-2.5 text-sm text-white outline-none focus:border-[#8b5cf6]/50 focus:ring-1 focus:ring-[#8b5cf6]/20 transition-all"
                  />
                  <p className="text-[11px] text-gray-600">
                    Needs <code>repo</code> write access.{" "}
                    <a
                      href="https://github.com/settings/tokens/new?scopes=repo"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#8b5cf6] hover:underline"
                    >
                      Generate token →
                    </a>
                  </p>
                </div>

                {pushError && (
                  <p className="text-xs text-[#f44250] bg-[#f44250]/10 border border-[#f44250]/20 rounded-lg px-3 py-2">
                    {pushError}
                  </p>
                )}

                <div className="flex gap-2 pt-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowPushModal(false)}
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    loading={isPushing}
                    onClick={handlePush}
                    disabled={!githubToken.trim()}
                    icon={<GitPullRequest className="w-3.5 h-3.5" />}
                    className="flex-1"
                  >
                    {isPushing ? "Pushing…" : "Push & Create PR"}
                  </Button>
                </div>
              </>
            ) : (
              <div className="space-y-4">
                <div className="rounded-lg bg-[#00d26a]/10 border border-[#00d26a]/20 p-4 space-y-1">
                  <p className="text-sm text-[#00d26a] font-medium">✓ Pull request created!</p>
                  <a
                    href={pushSuccess}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-[#8b5cf6] hover:underline break-all"
                  >
                    {pushSuccess}
                  </a>
                </div>
                <Button size="sm" variant="ghost" onClick={() => setShowPushModal(false)} className="w-full">
                  Close
                </Button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </main>
  );
}
