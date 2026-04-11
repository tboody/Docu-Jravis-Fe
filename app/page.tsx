"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ShieldAlert,
  Network,
  GitCommit,
  Bug,
  MessageSquare,
  ArrowRight,
  PenLine,
  RefreshCw,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import type { AnalysisMode } from "@/types/analysis";

const MODES = [
  {
    id: "security" as AnalysisMode,
    icon: ShieldAlert,
    label: "Security Scan",
    description: "Detect OWASP Top 10 vulnerabilities with regex patterns, Go AST analysis, and data-flow taint tracking across any language.",
    color: "#f44250",
    tag: "OWASP A01–A10",
  },
  {
    id: "impact" as AnalysisMode,
    icon: Network,
    label: "Impact Analysis",
    description: "Understand the blast radius of a code change. Builds a BFS call graph and computes a 0–100 risk score across any language.",
    color: "#8b5cf6",
    tag: "Call Graph",
  },
  {
    id: "why" as AnalysisMode,
    icon: GitCommit,
    label: "Why Analysis",
    description: "Answers 'Why does this code exist?' by analysing git history, caller relationships, and test coverage for any file or function.",
    color: "#3b82f6",
    tag: "Git History",
  },
  {
    id: "debug" as AnalysisMode,
    icon: Bug,
    label: "Debug",
    description: "Find which commit in a date range is most likely to have introduced a specific bug.",
    color: "#f59e0b",
    tag: "Bisect",
  },
  {
    id: "explain" as AnalysisMode,
    icon: MessageSquare,
    label: "Explain Commit",
    description: "Have an AI-powered conversation about any commit. Ask follow-up questions about the diff.",
    color: "#00d26a",
    tag: "Interactive",
  },
  {
    id: "update_docs" as AnalysisMode,
    icon: RefreshCw,
    label: "Update Docs",
    description: "Automatically updates existing documentation files in documentation/ to match the current codebase, then opens a GitHub PR.",
    color: "#06b6d4",
    tag: "Auto-PR",
  },
  {
    id: "write_docs" as AnalysisMode,
    icon: PenLine,
    label: "Write Docs",
    description: "Generates brand-new documentation for any topic by letting Claude explore your codebase and produce detailed, accurate docs.",
    color: "#a78bfa",
    tag: "AI-Generated",
  },
];

const DEMO_LINES = [
  "$ codeflowai -security ./internal/auth",
  "",
  "  SECURITY SCAN  —  internal/auth",
  "  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━",
  "  4 findings  ·  1 CRITICAL  2 HIGH  1 MEDIUM",
  "",
  "  [CRITICAL] SQL Injection — A03",
  "  internal/auth/db.go:87",
  "  → fmt.Sprintf(\"SELECT * WHERE id=%s\", id)",
  "",
  "  [HIGH] Hardcoded Secret — A02",
  "  internal/auth/jwt.go:12",
  "  → secret := \"supersecret123\"",
  "",
  "  ✓ Files: 14  ·  Lines: 892  ·  1.2s",
];

function AnimatedTerminal() {
  const [shown, setShown] = useState(1);

  useState(() => {
    let i = 1;
    const tick = setInterval(() => {
      i++;
      setShown(i);
      if (i >= DEMO_LINES.length) clearInterval(tick);
    }, 140);
  });

  return (
    <div className="rounded-xl border border-[#1e1e1e] bg-[#0d0d0d] overflow-hidden shadow-2xl shadow-black/50 w-full max-w-xl">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-[#1e1e1e] bg-[#111111]">
        <span className="w-3 h-3 rounded-full bg-[#f44250]/70" />
        <span className="w-3 h-3 rounded-full bg-[#f59e0b]/70" />
        <span className="w-3 h-3 rounded-full bg-[#00d26a]/70" />
        <span className="ml-3 text-xs text-gray-600 font-mono">demo — security scan</span>
      </div>
      <div className="p-5 font-mono text-xs leading-5 min-h-52">
        {DEMO_LINES.slice(0, shown).map((line, i) => (
          <div
            key={i}
            className={
              line.includes("[CRITICAL]")
                ? "text-[#f44250]"
                : line.includes("[HIGH]")
                  ? "text-[#f59e0b]"
                  : line.startsWith("  ✓")
                    ? "text-[#00d26a]"
                    : line.startsWith("$")
                      ? "text-[#8b5cf6]"
                      : line.includes("→")
                        ? "text-[#e5c07b] pl-4"
                        : "text-gray-400"
            }
          >
            {line || "\u00A0"}
          </div>
        ))}
        {shown < DEMO_LINES.length && (
          <span className="text-[#00d26a] cursor-blink">▋</span>
        )}
      </div>
    </div>
  );
}

export default function LandingPage() {
  const router = useRouter();
  const [repoUrl, setRepoUrl] = useState("");
  const [selectedMode, setSelectedMode] = useState<AnalysisMode>("security");

  const handleStart = () => {
    const params = new URLSearchParams({ mode: selectedMode });
    if (repoUrl.trim()) params.set("repo_url", repoUrl.trim());
    router.push(`/analyze?${params}`);
  };

  return (
    <main className="min-h-screen bg-[#0a0a0a] text-white overflow-x-hidden">
      {/* Nav */}
      <nav className="fixed top-0 inset-x-0 z-50 border-b border-[#1e1e1e] bg-[#0a0a0a]/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-5 h-5 text-[#8b5cf6]" />
            <span className="font-semibold text-sm tracking-tight">CodeFlowAI</span>
          </div>
          <div className="flex items-center gap-3">
            <Button size="sm" onClick={() => router.push("/analyze")}>
              Launch App
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-32 pb-24 px-6">
        <div className="absolute inset-0 bg-grid opacity-25" />
        <div className="absolute top-20 left-1/4 w-96 h-96 rounded-full bg-[#8b5cf6]/8 blur-3xl pointer-events-none" />
        <div className="absolute top-40 right-1/4 w-64 h-64 rounded-full bg-[#3b82f6]/8 blur-3xl pointer-events-none" />

        <div className="relative max-w-6xl mx-auto">
          <div className="flex flex-col lg:flex-row items-center gap-16">
            <motion.div
              className="flex-1 space-y-8 text-center lg:text-left"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[#8b5cf6]/30 bg-[#8b5cf6]/10 px-4 py-1.5 text-xs text-[#8b5cf6]">
                <Sparkles className="w-3.5 h-3.5" />
                Powered by Claude AI
              </div>

              <h1 className="text-5xl lg:text-6xl font-bold leading-tight tracking-tight">
                Understand
                <br />
                <span
                  className="text-transparent bg-clip-text"
                  style={{
                    backgroundImage:
                      "linear-gradient(135deg, #8b5cf6 0%, #3b82f6 50%, #00d26a 100%)",
                  }}
                >
                  any codebase
                </span>
                <br />
                in seconds.
              </h1>

              <p className="text-lg text-gray-400 leading-8 max-w-lg mx-auto lg:mx-0">
                AI-powered security scanning, change-impact modelling, git-history
                archaeology, and auto-documentation — across Go, Python, JavaScript,
                TypeScript, Rust, Java, and more.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto lg:mx-0">
                <input
                  type="url"
                  placeholder="https://github.com/org/repo"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleStart()}
                  className="flex-1 bg-[#111111] border border-[#1e1e1e] rounded-lg px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-[#8b5cf6]/50 focus:ring-1 focus:ring-[#8b5cf6]/30 font-mono transition-all"
                />
                <Button
                  size="lg"
                  onClick={handleStart}
                  icon={<ArrowRight className="w-4 h-4" />}
                >
                  Analyse
                </Button>
              </div>

              <div className="flex items-center gap-6 justify-center lg:justify-start text-sm text-gray-600">
                <span className="flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-[#f59e0b]" />
                  Real-time streaming
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-[#f44250]" />
                  OWASP Top 10
                </span>
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#8b5cf6]" />
                  Multi-language
                </span>
              </div>
            </motion.div>

            <motion.div
              className="flex-1 flex justify-center lg:justify-end w-full"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <AnimatedTerminal />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Mode cards */}
      <section className="py-20 px-6 border-t border-[#1e1e1e]">
        <div className="max-w-6xl mx-auto">
          <motion.div
            className="text-center mb-14"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-3xl font-bold mb-4">Seven analysis modes</h2>
            <p className="text-gray-500 max-w-lg mx-auto">
              Each mode is a specialised AI agent with its own system prompt and
              pre-computed signals extracted directly from your codebase.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {MODES.map((m, i) => {
              const Icon = m.icon;
              const active = selectedMode === m.id;
              return (
                <motion.button
                  key={m.id}
                  onClick={() => setSelectedMode(m.id)}
                  className={`text-left p-5 rounded-xl border transition-all duration-200 group ${
                    active
                      ? "border-[#8b5cf6]/40 bg-[#8b5cf6]/5"
                      : "border-[#1e1e1e] bg-[#111111] hover:border-[#2a2a2a] hover:bg-[#141414]"
                  }`}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.07 }}
                >
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center mb-4"
                    style={{ background: `${m.color}18`, border: `1px solid ${m.color}25` }}
                  >
                    <Icon className="w-5 h-5" style={{ color: m.color }} />
                  </div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold text-white/90">{m.label}</h3>
                    <span
                      className="text-[10px] font-mono px-2 py-0.5 rounded"
                      style={{ background: `${m.color}15`, color: m.color }}
                    >
                      {m.tag}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 leading-5">{m.description}</p>
                </motion.button>
              );
            })}
          </div>

          <div className="mt-10 flex justify-center">
            <Button
              size="lg"
              onClick={handleStart}
              icon={<ArrowRight className="w-4 h-4" />}
            >
              Start with {MODES.find((m) => m.id === selectedMode)?.label}
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#1e1e1e] py-8 px-6">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-[#8b5cf6]" />
            <span className="text-sm text-gray-500">CodeFlowAI</span>
          </div>
          <p className="text-xs text-gray-700 text-center">
            Final Year Project — AI-Powered Go Code Intelligence
          </p>
        </div>
      </footer>
    </main>
  );
}
