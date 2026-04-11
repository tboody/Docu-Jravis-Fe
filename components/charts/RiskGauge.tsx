"use client";

import { riskColor } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";

interface RiskGaugeProps {
  score: number;
  level: string;
  size?: number;
}

export function RiskGauge({ score, level, size = 160 }: RiskGaugeProps) {
  const [animated, setAnimated] = useState(0);
  const animRef = useRef<number | undefined>(undefined);
  const color = riskColor(level);

  useEffect(() => {
    let start: number | null = null;
    const duration = 1200;

    const step = (ts: number) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      setAnimated(Math.round(ease * score));
      if (progress < 1) {
        animRef.current = requestAnimationFrame(step);
      }
    };

    animRef.current = requestAnimationFrame(step);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [score]);

  const r = (size - 24) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  const strokeDashoffset = circumference - (animated / 100) * circumference;

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          {/* Track */}
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke="#1e1e1e"
            strokeWidth={10}
          />
          {/* Progress */}
          <circle
            cx={cx}
            cy={cy}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={10}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            style={{ transition: "stroke-dashoffset 0.05s linear", filter: `drop-shadow(0 0 6px ${color}80)` }}
          />
        </svg>
        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold font-mono" style={{ color }}>
            {animated}
          </span>
          <span className="text-xs text-gray-500 mt-0.5">/ 100</span>
        </div>
      </div>

      <div className="text-center">
        <div
          className="text-sm font-bold uppercase tracking-widest px-3 py-1 rounded-full"
          style={{ background: `${color}18`, color, border: `1px solid ${color}30` }}
        >
          {level} RISK
        </div>
      </div>
    </div>
  );
}
