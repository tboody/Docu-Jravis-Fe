"use client";

import { useEffect, useState } from "react";

interface SeverityBarProps {
  critical: number;
  high: number;
  medium: number;
  low: number;
}

const LEVELS = [
  { key: "critical" as const, label: "Critical", color: "#f44250" },
  { key: "high" as const, label: "High", color: "#f59e0b" },
  { key: "medium" as const, label: "Medium", color: "#3b82f6" },
  { key: "low" as const, label: "Low", color: "#6b7280" },
];

export function SeverityBar({ critical, high, medium, low }: SeverityBarProps) {
  const [animated, setAnimated] = useState(false);
  const counts = { critical, high, medium, low };
  const total = critical + high + medium + low;

  useEffect(() => {
    const t = setTimeout(() => setAnimated(true), 100);
    return () => clearTimeout(t);
  }, []);

  if (total === 0) return null;

  return (
    <div className="space-y-3">
      {LEVELS.map(({ key, label, color }) => {
        const val = counts[key];
        const pct = total > 0 ? (val / total) * 100 : 0;
        return (
          <div key={key} className="flex items-center gap-3">
            <span className="text-xs font-mono w-14 text-right" style={{ color }}>
              {label}
            </span>
            <div className="flex-1 h-2 bg-[#1e1e1e] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700 ease-out"
                style={{
                  width: animated ? `${pct}%` : "0%",
                  background: color,
                  boxShadow: `0 0 8px ${color}60`,
                }}
              />
            </div>
            <span className="text-xs font-mono text-gray-400 w-6 text-right">{val}</span>
          </div>
        );
      })}
    </div>
  );
}
