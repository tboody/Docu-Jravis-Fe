"use client";

import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { classificationLabel, riskColor } from "@/lib/utils";
import type { WhyResult } from "@/types/analysis";
import { GitCommit, History } from "lucide-react";

interface Props {
  result: WhyResult;
}

function NarrativeSection({ title, content, accent }: { title: string; content: string; accent?: string }) {
  if (!content) return null;
  return (
    <div className="space-y-2">
      <h4
        className="text-xs font-semibold uppercase tracking-widest"
        style={{ color: accent ?? "#8b5cf6" }}
      >
        {title}
      </h4>
      <p className="text-sm text-gray-300 leading-7 whitespace-pre-wrap">{content}</p>
    </div>
  );
}

function ConfidenceMeter({ score, label }: { score: number; label: string }) {
  const color = score >= 70 ? "#00d26a" : score >= 40 ? "#f59e0b" : "#f44250";
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <span className="text-xs text-gray-500">Confidence: {label}</span>
        <span className="text-sm font-mono font-bold" style={{ color }}>
          {score}%
        </span>
      </div>
      <div className="h-2 bg-[#1e1e1e] rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{ width: `${score}%`, background: color, boxShadow: `0 0 8px ${color}60` }}
        />
      </div>
    </div>
  );
}

const STILL_NEEDED_CONFIG = {
  YES: { color: "#00d26a", label: "Yes, still needed" },
  UNCERTAIN: { color: "#f59e0b", label: "Uncertain" },
  POSSIBLY_NOT: { color: "#f44250", label: "Possibly not needed" },
} as const;

export function WhyResults({ result }: Props) {
  const classification = classificationLabel(result.most_likely_reason || result.classification);
  const riskC = riskColor(result.risk_level);
  const needed = STILL_NEEDED_CONFIG[result.still_needed as keyof typeof STILL_NEEDED_CONFIG] ??
    { color: "#6b7280", label: result.still_needed };

  return (
    <div className="space-y-6">
      {/* Classification header */}
      <div className="rounded-xl border border-[#1e1e1e] bg-[#111111] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between">
          <div className="space-y-1.5">
            <p className="text-xs text-gray-500 uppercase tracking-widest">Classification</p>
            <Badge label={classification.label} variant="custom" color={classification.color} />
          </div>
          <div className="space-y-1.5 text-right">
            <p className="text-xs text-gray-500 uppercase tracking-widest">Still Needed</p>
            <Badge label={needed.label} variant="custom" color={needed.color} />
          </div>
          <div className="space-y-1.5 text-right">
            <p className="text-xs text-gray-500 uppercase tracking-widest">Removal Risk</p>
            <Badge label={result.risk_level} variant="custom" color={riskC} />
          </div>
        </div>

        <ConfidenceMeter score={result.confidence_score} label={result.confidence} />
      </div>

      {/* Git history stats */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#8b5cf6]/10">
              <GitCommit className="w-5 h-5 text-[#8b5cf6]" />
            </div>
            <div>
              <p className="text-2xl font-bold font-mono text-white/90">{result.total_commits}</p>
              <p className="text-xs text-gray-500">Commits Analysed</p>
            </div>
          </div>
        </Card>
        <Card>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#3b82f6]/10">
              <History className="w-5 h-5 text-[#3b82f6]" />
            </div>
            <div>
              <p className="text-2xl font-bold font-mono text-white/90">{result.history_days}</p>
              <p className="text-xs text-gray-500">Days of History</p>
            </div>
          </div>
        </Card>
      </div>

      {/* AI narrative */}
      <Card>
        <CardHeader>
          <CardTitle>AI Analysis</CardTitle>
        </CardHeader>
        <div className="space-y-6 divide-y divide-[#1e1e1e]">
          <NarrativeSection title="What It Does" content={result.what_it_does} />
          {result.evidence_summary && (
            <div className="pt-5">
              <NarrativeSection title="Evidence Summary" content={result.evidence_summary} accent="#f59e0b" />
            </div>
          )}
          {result.still_needed_reason && (
            <div className="pt-5">
              <NarrativeSection
                title="Is It Still Needed?"
                content={result.still_needed_reason}
                accent={needed.color}
              />
            </div>
          )}
          {result.what_breaks && (
            <div className="pt-5">
              <NarrativeSection title="What Breaks If Removed" content={result.what_breaks} accent="#f44250" />
            </div>
          )}
          {result.next_steps && (
            <div className="pt-5">
              <NarrativeSection title="Recommended Next Steps" content={result.next_steps} />
            </div>
          )}
          {result.unknowns && (
            <div className="pt-5">
              <NarrativeSection title="Unknowns" content={result.unknowns} accent="#6b7280" />
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
