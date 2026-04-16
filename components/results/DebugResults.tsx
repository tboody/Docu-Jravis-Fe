"use client";

import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { RawTextResult } from "@/types/analysis";
import { Bug, GitCommit, User, Calendar, MessageSquare, AlertTriangle, CheckCircle2, XCircle } from "lucide-react";

interface Props {
  result: RawTextResult;
}

interface DebugParsed {
  isLikely: boolean | null;     // null = unknown
  commitHash: string;
  author: string;
  date: string;
  message: string;
  confidence: string;
  explanation: string;
}

/**
 * Parse the structured TUI output from `views.RenderDebugResult`.
 * The Go binary emits (after ANSI stripping):
 *   ✓  Likely bug-causing commit identified          ← success marker
 *   ✗  Could not definitively identify the bug…      ← failure marker
 *   Commit Hash           <hash>                      ← KV from SummaryCard
 *   Author                <author>
 *   Date                  <date>
 *   Message               <msg>
 *   Confidence            <pct>
 *   EXPLANATION                                       ← Section title
 *     <indented explanation text>
 */
function parseDebugOutput(raw: string): DebugParsed {
  const lines = raw.split("\n");

  // Determine success/failure
  const isLikely = /✓.*[Ll]ikely|[Ll]ikely bug.*identified/i.test(raw)
    ? true
    : /✗.*[Cc]ould not|[Cc]ould not definitively/i.test(raw)
    ? false
    : null;

  // Extract KV pairs — format: "  Key                  Value"
  // Go binary: fmt.Sprintf("  %-20s", key) + value
  const kv: Record<string, string> = {};
  for (const line of lines) {
    // Match "  <key 1-25 chars> <2+ spaces> <value>"
    const m = line.match(/^\s{1,4}(Commit Hash|Author|Date|Message|Confidence)\s{2,}(.+)$/i);
    if (m) kv[m[1].trim().toLowerCase().replace(" ", "_")] = m[2].trim();
  }

  // Extract Explanation block — everything after "EXPLANATION" / "Explanation" up to a line of dashes or end
  let explanation = "";
  let inExplanation = false;
  for (const line of lines) {
    if (/^\s*(EXPLANATION|Explanation)\s*$/.test(line)) {
      inExplanation = true;
      continue;
    }
    if (inExplanation) {
      // Stop on divider lines, footer hints, or thick borders
      if (/^[\s─═━─]+$/.test(line) || /To view the commit/i.test(line)) break;
      // Strip leading indent (the Go binary indents 4 spaces)
      explanation += line.replace(/^    /, "") + "\n";
    }
  }
  explanation = explanation.trim();

  // Fallback: if nothing structured was found, try to salvage any non-noise text
  if (!kv["commit_hash"] && !explanation) {
    const NOISE = /^(remote:|Cloning|Resolving|Counting|Compressing|Receiving|Total |delta|From |HEAD|Removing|Already|Checking|Unpacking|auto-packing|Analyzing commits|Analyzed:|Date range|Bug:|Fetching|Loading|Initializing|DEBUG ANALYSIS|─|═|━|To view|✓|✗|╔|╚|║)/i;
    explanation = lines
      .filter((l) => !NOISE.test(l.trim()) && l.trim() !== "")
      .join("\n")
      .trim();
  }

  return {
    isLikely,
    commitHash: kv["commit_hash"] ?? "",
    author: kv["author"] ?? "",
    date: kv["date"] ?? "",
    message: kv["message"] ?? "",
    confidence: kv["confidence"] ?? "",
    explanation,
  };
}

function renderInline(text: string): string {
  return text
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/\*\*(.+?)\*\*/g, "<strong class='text-white'>$1</strong>")
    .replace(/`(.+?)`/g, "<code class='text-[#f59e0b] bg-[#f59e0b]/10 px-1 rounded text-xs'>$1</code>");
}

function MarkdownContent({ text }: { text: string }) {
  const lines = text.split("\n");
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];
  let listType: "ul" | "ol" | null = null;

  const flushList = (key: string) => {
    if (!listItems.length) return;
    const Tag = listType === "ol" ? "ol" : "ul";
    elements.push(
      <Tag key={key} className={`text-sm text-gray-300 leading-7 space-y-1 pl-5 ${listType === "ol" ? "list-decimal" : "list-disc"}`}>
        {listItems.map((item, i) => <li key={i} dangerouslySetInnerHTML={{ __html: renderInline(item) }} />)}
      </Tag>
    );
    listItems = [];
    listType = null;
  };

  lines.forEach((raw, idx) => {
    const line = raw.trimEnd();
    const ul = line.match(/^[-*]\s+(.*)/);
    const ol = line.match(/^\d+\.\s+(.*)/);
    if (ul) { if (listType === "ol") flushList(`fl-${idx}`); listType = "ul"; listItems.push(ul[1]); }
    else if (ol) { if (listType === "ul") flushList(`fl-${idx}`); listType = "ol"; listItems.push(ol[1]); }
    else {
      flushList(`fl-${idx}`);
      if (line.trim()) elements.push(<p key={idx} className="text-sm text-gray-300 leading-7" dangerouslySetInnerHTML={{ __html: renderInline(line) }} />);
    }
  });
  flushList("final");
  return <div className="space-y-2">{elements}</div>;
}

function MetaRow({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-3">
      <div className="flex items-center gap-2 w-32 shrink-0 mt-0.5">
        <Icon className="w-3.5 h-3.5 text-gray-500" />
        <span className="text-xs text-gray-500">{label}</span>
      </div>
      <span className="text-xs text-white/80 font-mono break-all">{value}</span>
    </div>
  );
}

function ConfidenceBar({ value }: { value: string }) {
  const num = parseInt(value.replace("%", ""), 10);
  if (isNaN(num)) return <span className="text-xs text-white/80">{value}</span>;
  const color = num >= 80 ? "#00d26a" : num >= 50 ? "#f59e0b" : "#f44250";
  const filled = Math.round(num / 10);
  return (
    <div className="flex items-center gap-3">
      <div className="flex gap-px">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="w-4 h-1.5 rounded-sm" style={{ background: i < filled ? color : "#2a2a2a" }} />
        ))}
      </div>
      <span className="text-xs font-semibold" style={{ color }}>{num}%</span>
    </div>
  );
}

export function DebugResults({ result }: Props) {
  const raw = result.output;

  if (!raw?.trim()) {
    return (
      <div className="rounded-xl border border-[#1e1e1e] bg-[#111] p-8 text-center text-gray-500 text-sm">
        No analysis output available.
      </div>
    );
  }

  const parsed = parseDebugOutput(raw);
  const hasCommit = !!(parsed.commitHash || parsed.author || parsed.date || parsed.message);

  return (
    <div className="space-y-6">
      {/* Header card */}
      <div className="rounded-xl border border-[#1e1e1e] bg-[#111111] p-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-[#f59e0b]/10 flex items-center justify-center shrink-0">
            <Bug className="w-6 h-6 text-[#f59e0b]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-gray-500 uppercase tracking-widest mb-1">Debug Analysis</p>
            {parsed.isLikely === true && (
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#00d26a] shrink-0" />
                <p className="text-sm font-semibold text-[#00d26a]">Likely bug-causing commit identified</p>
              </div>
            )}
            {parsed.isLikely === false && (
              <div className="flex items-center gap-2">
                <XCircle className="w-4 h-4 text-[#f44250] shrink-0" />
                <p className="text-sm font-semibold text-[#f44250]">Could not definitively identify the commit</p>
              </div>
            )}
            {parsed.isLikely === null && (
              <p className="text-sm font-semibold text-white">Bug Investigation Report</p>
            )}
          </div>
          <Badge label="Analyzed" variant="custom" color="#f59e0b" />
        </div>
      </div>

      {/* Commit details */}
      {hasCommit && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <GitCommit className="w-4 h-4 text-[#f59e0b]" />
              <CardTitle>Commit Details</CardTitle>
            </div>
          </CardHeader>
          <div className="px-6 pb-6 space-y-3">
            <MetaRow icon={GitCommit} label="Hash" value={parsed.commitHash} />
            <MetaRow icon={User} label="Author" value={parsed.author} />
            <MetaRow icon={Calendar} label="Date" value={parsed.date} />
            <MetaRow icon={MessageSquare} label="Message" value={parsed.message} />
            {parsed.confidence && (
              <div className="flex items-start gap-3">
                <div className="flex items-center gap-2 w-32 shrink-0 mt-0.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-gray-500" />
                  <span className="text-xs text-gray-500">Confidence</span>
                </div>
                <ConfidenceBar value={parsed.confidence} />
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Explanation */}
      {parsed.explanation && (
        <Card>
          <CardHeader>
            <CardTitle>Explanation</CardTitle>
          </CardHeader>
          <div className="px-6 pb-6">
            <MarkdownContent text={parsed.explanation} />
          </div>
        </Card>
      )}
    </div>
  );
}
