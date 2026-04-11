"use client";

import { cn, severityBg } from "@/lib/utils";

interface BadgeProps {
  label: string;
  variant?: "severity" | "custom" | "outline";
  color?: string;
  className?: string;
}

export function Badge({ label, variant = "outline", color, className }: BadgeProps) {
  if (variant === "severity") {
    return (
      <span
        className={cn(
          "inline-flex items-center rounded px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider font-mono",
          severityBg(label),
          className,
        )}
      >
        {label}
      </span>
    );
  }

  if (variant === "custom" && color) {
    return (
      <span
        className={cn(
          "inline-flex items-center rounded px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider",
          className,
        )}
        style={{
          background: `${color}18`,
          color,
          border: `1px solid ${color}30`,
        }}
      >
        {label}
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center rounded px-2 py-0.5 text-[11px] font-medium border border-white/10 text-gray-400 bg-white/5",
        className,
      )}
    >
      {label}
    </span>
  );
}
