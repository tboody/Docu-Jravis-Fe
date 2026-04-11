"use client";

import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { ExplainResult } from "@/types/analysis";
import { GitCommit, FileCode, User, Calendar } from "lucide-react";

interface Props {
  result: ExplainResult;
}

const GIT_NOISE = /^(remote:|Cloning|Resolving|Counting|Compressing|Receiving|Total |delta|From |HEAD|✓|Removing existing|Already|Checking out|Unpacking|auto-packing)/;

/** Strip git clone noise, return only meaningful lines */
function stripGitNoise(raw: string): string {
  return raw
    .split("\n")
    .filter((l) => !GIT_NOISE.test(l.trim()) && l.trim() !== "")
    .join("\n")
    .trim();
}

interface ParsedSection {
  title: string;
  content: string;
}

/**
 * Parse the cleaned output into sections.
 * Looks for:
 *   - Markdown  ##  headers
 *   - ALL CAPS lines used as headers
 *   - "Label:" lines at the start of a paragraph
 */
function parseSections(text: string): ParsedSection[] {
  const lines = text.split("\n");
  const sections: ParsedSection[] = [];
  let current: ParsedSection | null = null;

  const push = () => {
    if (current && current.content.trim()) sections.push({ ...current, content: current.content.trim() });
  };

  for (const raw of lines) {
    const line = raw.trimEnd();

    // ## Markdown header
    const mdMatch = line.match(/^#{1,3}\s+(.+)/);
    if (mdMatch) {
      push();
      current = { title: mdMatch[1].trim(), content: "" };
      continue;
    }

    // ALL CAPS header (≥3 words or common single-word section names)
    if (/^[A-Z][A-Z\s\-_&/]{3,}$/.test(line.trim()) && line.trim().length < 60) {
      push();
      current = { title: line.trim(), content: "" };
      continue;
    }

    // "Label:" pattern on its own line
    if (/^[A-Z][A-Za-z\s]{2,30}:$/.test(line.trim())) {
      push();
      current = { title: line.trim().replace(/:$/, ""), content: "" };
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

/** Map section titles to accent colours */
function accentFor(title: string): string {
  const t = title.toLowerCase();
  if (t.includes("summary") || t.includes("overview")) return "#00d26a";
  if (t.includes("what") && t.includes("changed")) return "#3b82f6";
  if (t.includes("why") || t.includes("motivation") || t.includes("reason")) return "#8b5cf6";
  if (t.includes("impact") || t.includes("effect")) return "#f59e0b";
  if (t.includes("file") || t.includes("diff")) return "#3b82f6";
  if (t.includes("risk") || t.includes("danger") || t.includes("break")) return "#f44250";
  if (t.includes("next") || t.includes("recommend") || t.includes("step")) return "#00d26a";
  if (t.includes("unknown") || t.includes("gap")) return "#6b7280";
  return "#00d26a";
}

function NarrativeSection({ title, content, accent }: { title: string; content: string; accent: string }) {
  return (
    <div className="space-y-2">
      <h4 className="text-xs font-semibold uppercase tracking-widest" style={{ color: accent }}>
        {title}
      </h4>
      <p className="text-sm text-gray-300 leading-7 whitespace-pre-wrap">{content}</p>
    </div>
  );
}

export function ExplainResults({ result }: Props) {
  const raw = (result as any).output as string | undefined;

  // ── If no text output, show placeholder ──────────────────────────────────
  if (!raw?.trim()) {
    return (
      <div className="rounded-xl border border-[#1e1e1e] bg-[#111] p-8 text-center text-gray-500 text-sm">
        No analysis output available.
      </div>
    );
  }

  const cleaned = stripGitNoise(raw);
  const sections = parseSections(cleaned);

  // Pull out "commit info" lines (short lines near the top that look like metadata)
  const metaLines = cleaned
    .split("\n")
    .slice(0, 10)
    .filter((l) => /^(commit|author|date|hash|message)/i.test(l.trim()));

  return (
    <div className="space-y-6">
      {/* Header card */}
      <div className="rounded-xl border border-[#1e1e1e] bg-[#111111] p-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-lg bg-[#00d26a]/10 flex items-center justify-center shrink-0">
            <GitCommit className="w-6 h-6 text-[#00d26a]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-gray-500 uppercase tracking-widest">Commit Explanation</p>
            <p className="text-base font-semibold text-white mt-1 truncate">
              {result.commit_message || "Commit Analysis"}
            </p>
          </div>
          <Badge label="Explained" variant="custom" color="#00d26a" />
        </div>

        {/* Meta info if available */}
        {metaLines.length > 0 && (
          <div className="mt-4 pt-4 border-t border-[#1e1e1e] grid grid-cols-1 sm:grid-cols-3 gap-3">
            {metaLines.map((l, i) => {
              const [label, ...rest] = l.split(/:\s*/);
              const icons: Record<string, React.ElementType> = { commit: GitCommit, hash: FileCode, author: User, date: Calendar };
              const Icon = icons[label?.toLowerCase()] ?? GitCommit;
              return (
                <div key={i} className="flex items-center gap-2">
                  <Icon className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                  <span className="text-xs text-gray-500 capitalize">{label}:</span>
                  <span className="text-xs text-white/80 font-mono truncate">{rest.join(": ")}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Parsed sections as cards */}
      {sections.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>AI Analysis</CardTitle>
          </CardHeader>
          <div className="space-y-6 divide-y divide-[#1e1e1e]">
            {sections.map((sec, i) => (
              <div key={i} className={i > 0 ? "pt-5" : ""}>
                <NarrativeSection title={sec.title} content={sec.content} accent={accentFor(sec.title)} />
              </div>
            ))}
          </div>
        </Card>
      ) : (
        /* Fallback: render cleaned text nicely if no sections detected */
        <Card>
          <CardHeader>
            <CardTitle>AI Analysis</CardTitle>
          </CardHeader>
          <div className="px-6 pb-6">
            <p className="text-sm text-gray-300 leading-7 whitespace-pre-wrap">{cleaned}</p>
          </div>
        </Card>
      )}
    </div>
  );
}

