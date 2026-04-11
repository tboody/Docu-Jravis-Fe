"use client";

import { Badge } from "@/components/ui/Badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/Card";
import { SeverityBar } from "@/components/charts/SeverityBar";
import { severityBg } from "@/lib/utils";
import type { SecurityFinding, SecurityResult } from "@/types/analysis";
import { ChevronDown, ChevronUp, FileCode, ShieldAlert } from "lucide-react";
import { useState } from "react";

interface Props {
  result: SecurityResult;
}

function FindingCard({ f }: { f: SecurityFinding }) {
  const [open, setOpen] = useState(false);

  return (
    <div
      className={`rounded-lg border transition-all duration-200 ${
        open ? "border-white/10 bg-[#111]" : "border-[#1e1e1e] bg-[#0d0d0d] hover:border-white/8"
      }`}
    >
      {/* Header */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-start gap-3 p-4 text-left"
      >
        <Badge label={f.severity} variant="severity" className="shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-white/90 truncate">
            {f.title || f.rule_id}
          </p>
          <p className="text-xs text-gray-500 mt-0.5 font-mono truncate">
            {f.file}
            {f.line ? `:${f.line}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {f.category && (
            <span className="text-[10px] text-gray-500 font-mono hidden sm:block">
              {f.category}
            </span>
          )}
          {open ? (
            <ChevronUp className="w-4 h-4 text-gray-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-gray-500" />
          )}
        </div>
      </button>

      {/* Expanded body */}
      {open && (
        <div className="px-4 pb-4 space-y-4 border-t border-[#1e1e1e] pt-4">
          {f.snippet && (
            <div>
              <p className="text-[11px] text-gray-500 uppercase tracking-wider mb-2">Snippet</p>
              <pre className="text-xs font-mono bg-[#0a0a0a] border border-[#1e1e1e] rounded-lg p-3 overflow-x-auto text-[#e5c07b] leading-5">
                {f.snippet}
              </pre>
            </div>
          )}

          {f.explanation && (
            <Section title="Explanation" text={f.explanation} />
          )}
          {f.why_dangerous && (
            <Section title="Why Dangerous" text={f.why_dangerous} color="#f44250" />
          )}
          {f.how_to_fix && (
            <Section title="How to Fix" text={f.how_to_fix} color="#00d26a" />
          )}

          <div className="flex items-center gap-2 flex-wrap pt-1">
            <span className="text-[10px] text-gray-600 font-mono">Detected by: {f.detected_by}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function Section({ title, text, color }: { title: string; text: string; color?: string }) {
  return (
    <div>
      <p
        className="text-[11px] uppercase tracking-wider mb-1.5"
        style={{ color: color ?? "#6b7280" }}
      >
        {title}
      </p>
      <p className="text-sm text-gray-300 leading-6 whitespace-pre-wrap">{text}</p>
    </div>
  );
}

export function SecurityResults({ result }: Props) {
  const [filter, setFilter] = useState<string>("ALL");
  const severities = ["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW"];

  const visible = result.findings.filter(
    (f) => filter === "ALL" || f.severity === filter,
  );

  return (
    <div className="space-y-6">
      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Critical", value: result.critical, color: "#f44250" },
          { label: "High", value: result.high, color: "#f59e0b" },
          { label: "Medium", value: result.medium, color: "#3b82f6" },
          { label: "Low", value: result.low, color: "#6b7280" },
        ].map(({ label, value, color }) => (
          <div
            key={label}
            className="rounded-xl border p-4 text-center cursor-pointer transition-all"
            style={{
              borderColor: filter === label.toUpperCase() ? color : "#1e1e1e",
              background: filter === label.toUpperCase() ? `${color}10` : "#111111",
            }}
            onClick={() =>
              setFilter((f) => (f === label.toUpperCase() ? "ALL" : label.toUpperCase()))
            }
          >
            <p className="text-2xl font-bold font-mono" style={{ color }}>
              {value}
            </p>
            <p className="text-xs text-gray-500 mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Chart + scan meta */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Severity Distribution</CardTitle>
          </CardHeader>
          <SeverityBar
            critical={result.critical}
            high={result.high}
            medium={result.medium}
            low={result.low}
          />
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Scan Summary</CardTitle>
          </CardHeader>
          <div className="space-y-2.5">
            {[
              { k: "Files Scanned", v: result.files_scanned.toLocaleString() },
              { k: "Lines Scanned", v: result.lines_scanned.toLocaleString() },
              { k: "Scan Duration", v: `${result.scan_duration_ms}ms` },
              { k: "Total Findings", v: result.total },
            ].map(({ k, v }) => (
              <div key={k} className="flex justify-between items-center text-sm">
                <span className="text-gray-500">{k}</span>
                <span className="font-mono text-white/80">{v}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-1">
        {severities.map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
              filter === s
                ? "bg-[#8b5cf6] text-white"
                : "text-gray-500 hover:text-white hover:bg-white/5"
            }`}
          >
            {s}
            {s !== "ALL" && (
              <span className="ml-1 opacity-60">
                {result.findings.filter((f) => f.severity === s).length}
              </span>
            )}
          </button>
        ))}
        <span className="ml-auto text-xs text-gray-600 flex items-center gap-1">
          <ShieldAlert className="w-3.5 h-3.5" />
          {visible.length} finding{visible.length !== 1 ? "s" : ""}
        </span>
      </div>

      {/* Findings list */}
      <div className="space-y-2">
        {visible.length === 0 ? (
          <div className="text-center py-12 text-gray-600">
            <FileCode className="w-8 h-8 mx-auto mb-3 opacity-30" />
            <p>No {filter.toLowerCase()} findings</p>
          </div>
        ) : (
          visible.map((f, i) => <FindingCard key={f.id || i} f={f} />)
        )}
      </div>
    </div>
  );
}
