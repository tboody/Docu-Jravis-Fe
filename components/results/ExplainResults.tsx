"use client";

import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { ExplainResult } from "@/types/analysis";
import { GitCommit } from "lucide-react";

interface Props {
  result: ExplainResult;
}

interface ParsedSection {
  title: string;
  content: string;
}

/**
 * Extract the AI answer from the raw binary output.
 * Priority: <answer> tag → <analysis> tag → strip all terminal noise
 */
function extractAnswer(raw: string): string {
  // 1. Try <answer>...</answer>
  const answerMatch = raw.match(/<answer>([\s\S]*?)<\/answer>/i);
  if (answerMatch) return answerMatch[1].trim();

  // 2. Try <analysis>...</analysis>
  const analysisMatch = raw.match(/<analysis>([\s\S]*?)<\/analysis>/i);
  if (analysisMatch) return analysisMatch[1].trim();

  // 3. Strip all terminal / process noise and return what's left
  const NOISE = /^(remote:|Cloning|Resolving|Counting|Compressing|Receiving|Total |delta|From |HEAD|✓|✗|Removing|Already|Checking|Unpacking|auto-packing|Loading|Fetching|Initializing|>|╔|╚|║|\d+[a-f]{6,}|Successfully cloned|Local path)/;
  return raw
    .split("\n")
    .filter((l) => !NOISE.test(l.trim()) && l.trim() !== "")
    .join("\n")
    .trim();
}

/** Parse markdown into sections split on ## / ### headers */
function parseSections(text: string): ParsedSection[] {
  const lines = text.split("\n");
  const sections: ParsedSection[] = [];
  let current: ParsedSection | null = null;

  const push = () => {
    if (current && current.content.trim())
      sections.push({ ...current, content: current.content.trim() });
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    const mdMatch = line.match(/^#{1,3}\s+(.+)/);
    if (mdMatch) {
      push();
      current = { title: mdMatch[1].trim(), content: "" };
      continue;
    }
    if (current) {
      current.content += line + "\n";
    } else if (line.trim()) {
      current = { title: "Overview", content: line + "\n" };
    }
  }
  push();
  return sections;
}

function accentFor(title: string): string {
  const t = title.toLowerCase();
  if (t.includes("what") && t.includes("changed")) return "#3b82f6";
  if (t.includes("contain") || t.includes("file")) return "#8b5cf6";
  if (t.includes("why") || t.includes("reason") || t.includes("added") || t.includes("motivation")) return "#8b5cf6";
  if (t.includes("impact") || t.includes("effect")) return "#f59e0b";
  if (t.includes("risk") || t.includes("break") || t.includes("danger")) return "#f44250";
  if (t.includes("next") || t.includes("step") || t.includes("recommend")) return "#00d26a";
  if (t.includes("summary") || t.includes("overview")) return "#00d26a";
  return "#00d26a";
}

/** Render markdown content — handles **bold**, bullet lists, numbered lists */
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
        {listItems.map((item, i) => (
          <li key={i} dangerouslySetInnerHTML={{ __html: renderInline(item) }} />
        ))}
      </Tag>
    );
    listItems = [];
    listType = null;
  };

  lines.forEach((raw, idx) => {
    const line = raw.trimEnd();
    const ulMatch = line.match(/^[-*]\s+(.*)/);
    const olMatch = line.match(/^\d+\.\s+(.*)/);

    if (ulMatch) {
      if (listType === "ol") flushList(`fl-${idx}`);
      listType = "ul";
      listItems.push(ulMatch[1]);
    } else if (olMatch) {
      if (listType === "ul") flushList(`fl-${idx}`);
      listType = "ol";
      listItems.push(olMatch[1]);
    } else {
      flushList(`fl-${idx}`);
      if (line.trim()) {
        elements.push(
          <p key={idx} className="text-sm text-gray-300 leading-7"
            dangerouslySetInnerHTML={{ __html: renderInline(line) }} />
        );
      }
    }
  });
  flushList("final");

  return <div className="space-y-2">{elements}</div>;
}

function renderInline(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "<strong class='text-white'>$1</strong>")
    .replace(/`(.+?)`/g, "<code class='text-[#8b5cf6] bg-[#8b5cf6]/10 px-1 rounded text-xs'>$1</code>");
}

export function ExplainResults({ result }: Props) {
  const raw = (result as unknown as { output?: string }).output;

  if (!raw?.trim()) {
    return (
      <div className="rounded-xl border border-[#1e1e1e] bg-[#111] p-8 text-center text-gray-500 text-sm">
        No analysis output available.
      </div>
    );
  }

  const answer = extractAnswer(raw);
  const sections = parseSections(answer);

  // Extract commit hash from raw output (40-char hex near the top)
  const hashMatch = raw.match(/\b([0-9a-f]{40})\b/);
  const shortHash = hashMatch ? hashMatch[1].slice(0, 7) : null;

  // Extract commit message from raw output (lines starting with "docs:" / "feat:" etc.)
  const commitMsgMatch = raw.match(/commit message[:\s]*["']?([^\n"']+)/i)
    || raw.match(/"((?:docs|feat|fix|chore|refactor|style|test|perf|ci|build|revert)[^"]+)"/i);
  const commitMsg = result.commit_message || commitMsgMatch?.[1] || null;

  return (
    <div className="space-y-6">
      {/* Header card */}
      <div className="rounded-xl border border-[#1e1e1e] bg-[#111111] p-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-[#00d26a]/10 flex items-center justify-center shrink-0">
            <GitCommit className="w-6 h-6 text-[#00d26a]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-gray-500 uppercase tracking-widest mb-1">Commit Explanation</p>
            {commitMsg && (
              <p className="text-sm font-semibold text-white truncate">{commitMsg}</p>
            )}
            {shortHash && (
              <p className="text-xs text-gray-500 font-mono mt-0.5">{shortHash}</p>
            )}
          </div>
          <Badge label="Explained" variant="custom" color="#00d26a" />
        </div>
      </div>

      {/* Sections */}
      {sections.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>AI Analysis</CardTitle>
          </CardHeader>
          <div className="space-y-6 divide-y divide-[#1e1e1e]">
            {sections.map((sec, i) => (
              <div key={i} className={i > 0 ? "pt-5" : ""}>
                <div className="space-y-3">
                  <h4
                    className="text-xs font-semibold uppercase tracking-widest"
                    style={{ color: accentFor(sec.title) }}
                  >
                    {sec.title}
                  </h4>
                  <MarkdownContent text={sec.content} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>AI Analysis</CardTitle>
          </CardHeader>
          <div className="px-6 pb-6">
            <MarkdownContent text={answer} />
          </div>
        </Card>
      )}
    </div>
  );
}

