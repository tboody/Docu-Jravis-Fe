"use client";

import { RiskGauge } from "@/components/charts/RiskGauge";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import type { ImpactResult } from "@/types/analysis";
import { CheckCircle2, Network, Package, XCircle } from "lucide-react";

interface Props {
  result: ImpactResult;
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

export function ImpactResults({ result }: Props) {
  return (
    <div className="space-y-6">
      {/* Risk header */}
      <div className="flex flex-col sm:flex-row items-center gap-8 p-6 rounded-xl border border-[#1e1e1e] bg-[#111111]">
        <RiskGauge score={result.risk_score} level={result.risk_level} />

        <div className="flex-1 grid grid-cols-2 gap-4">
          {[
            { label: "Direct Callers", value: result.direct_callers, icon: Network },
            { label: "Total Callers", value: `${result.total_callers} (depth ≤${result.max_graph_depth})`, icon: Network },
            { label: "Affected Packages", value: result.affected_packages, icon: Package },
            {
              label: "Test Coverage",
              value: result.has_tests ? "Present" : "None found",
              icon: result.has_tests ? CheckCircle2 : XCircle,
              color: result.has_tests ? "#00d26a" : "#f44250",
            },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="rounded-lg bg-[#0d0d0d] border border-[#1e1e1e] p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Icon
                  className="w-3.5 h-3.5"
                  style={{ color: color ?? "#6b7280" }}
                />
                <span className="text-[11px] text-gray-500 uppercase tracking-wider">{label}</span>
              </div>
              <p className="text-sm font-mono font-medium text-white/80">{value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Critical systems */}
      {result.critical_systems?.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Critical Systems Involved</CardTitle>
          </CardHeader>
          <div className="flex flex-wrap gap-2">
            {result.critical_systems.map((s) => (
              <Badge key={s} label={s} variant="custom" color="#f44250" />
            ))}
          </div>
        </Card>
      )}

      {/* AI narrative */}
      <Card>
        <CardHeader>
          <CardTitle>AI Analysis</CardTitle>
        </CardHeader>
        <div className="space-y-6 divide-y divide-[#1e1e1e]">
          <NarrativeSection title="What This Code Does" content={result.what_changing} />
          <div className="pt-5">
            <NarrativeSection title="Direct Impact" content={result.direct_impact} accent="#f59e0b" />
          </div>
          <div className="pt-5">
            <NarrativeSection title="Indirect / Transitive Impact" content={result.indirect_impact} accent="#3b82f6" />
          </div>
          {result.critical_paths && (
            <div className="pt-5">
              <NarrativeSection title="Critical Call Chains" content={result.critical_paths} accent="#f44250" />
            </div>
          )}
          {result.safety_net && (
            <div className="pt-5">
              <NarrativeSection title="Safety Net" content={result.safety_net} accent="#00d26a" />
            </div>
          )}
          <div className="pt-5">
            <NarrativeSection title="Risk Assessment" content={result.risk_assessment} />
          </div>
          {result.testing_strategy && (
            <div className="pt-5">
              <NarrativeSection title="Testing Strategy" content={result.testing_strategy} accent="#00d26a" />
            </div>
          )}
          {result.next_steps && (
            <div className="pt-5">
              <NarrativeSection title="Recommended Next Steps" content={result.next_steps} />
            </div>
          )}
          {result.unknowns && (
            <div className="pt-5">
              <NarrativeSection title="Unknowns & Gaps" content={result.unknowns} accent="#6b7280" />
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
