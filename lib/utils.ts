import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function severityColor(sev: string): string {
  switch (sev?.toUpperCase()) {
    case "CRITICAL":
      return "text-[#f44250]";
    case "HIGH":
      return "text-[#f59e0b]";
    case "MEDIUM":
      return "text-[#3b82f6]";
    case "LOW":
      return "text-[#6b7280]";
    default:
      return "text-gray-400";
  }
}

export function severityBg(sev: string): string {
  switch (sev?.toUpperCase()) {
    case "CRITICAL":
      return "bg-[#f44250]/10 text-[#f44250] border border-[#f44250]/20";
    case "HIGH":
      return "bg-[#f59e0b]/10 text-[#f59e0b] border border-[#f59e0b]/20";
    case "MEDIUM":
      return "bg-[#3b82f6]/10 text-[#3b82f6] border border-[#3b82f6]/20";
    case "LOW":
      return "bg-[#6b7280]/10 text-[#6b7280] border border-[#6b7280]/20";
    default:
      return "bg-white/5 text-gray-400 border border-white/10";
  }
}

export function riskColor(level: string): string {
  switch (level?.toUpperCase()) {
    case "CRITICAL":
      return "#f44250";
    case "HIGH":
      return "#f59e0b";
    case "MEDIUM":
      return "#3b82f6";
    case "LOW":
      return "#22c55e";
    default:
      return "#6b7280";
  }
}

export function classificationLabel(cls: string): { label: string; color: string } {
  const map: Record<string, { label: string; color: string }> = {
    business_logic: { label: "Business Logic", color: "#8b5cf6" },
    backward_compat: { label: "Backward Compatibility", color: "#3b82f6" },
    bug_workaround: { label: "Bug Workaround", color: "#f59e0b" },
    security: { label: "Security Hardening", color: "#f44250" },
    dead_code: { label: "Dead Code", color: "#6b7280" },
    uncertain: { label: "Uncertain", color: "#9ca3af" },
  };
  const key = cls?.toLowerCase().replace(/\s+/g, "_");
  return map[key] ?? { label: cls ?? "Unknown", color: "#9ca3af" };
}
