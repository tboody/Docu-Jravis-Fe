import { describe, it, expect } from "vitest";
import {
  cn,
  severityColor,
  severityBg,
  riskColor,
  classificationLabel,
} from "@/lib/utils";

// ── cn() ─────────────────────────────────────────────────────────────────────

describe("cn", () => {
  it("merges class names", () => {
    expect(cn("a", "b")).toBe("a b");
  });

  it("deduplicates conflicting Tailwind classes", () => {
    // tailwind-merge resolves conflicts: last wins
    expect(cn("text-red-500", "text-blue-500")).toBe("text-blue-500");
  });

  it("ignores falsy values", () => {
    expect(cn("a", false, undefined, null, "b")).toBe("a b");
  });
});

// ── severityColor() ──────────────────────────────────────────────────────────

describe("severityColor", () => {
  it("returns red for CRITICAL", () => {
    expect(severityColor("CRITICAL")).toBe("text-[#f44250]");
  });

  it("returns amber for HIGH", () => {
    expect(severityColor("HIGH")).toBe("text-[#f59e0b]");
  });

  it("returns blue for MEDIUM", () => {
    expect(severityColor("MEDIUM")).toBe("text-[#3b82f6]");
  });

  it("returns gray for LOW", () => {
    expect(severityColor("LOW")).toBe("text-[#6b7280]");
  });

  it("is case-insensitive", () => {
    expect(severityColor("critical")).toBe("text-[#f44250]");
    expect(severityColor("high")).toBe("text-[#f59e0b]");
  });

  it("returns default gray for unknown severity", () => {
    expect(severityColor("UNKNOWN")).toBe("text-gray-400");
    expect(severityColor("")).toBe("text-gray-400");
  });
});

// ── severityBg() ─────────────────────────────────────────────────────────────

describe("severityBg", () => {
  it("returns critical badge classes for CRITICAL", () => {
    const result = severityBg("CRITICAL");
    expect(result).toContain("bg-[#f44250]/10");
    expect(result).toContain("text-[#f44250]");
    expect(result).toContain("border");
  });

  it("returns high badge classes for HIGH", () => {
    const result = severityBg("HIGH");
    expect(result).toContain("bg-[#f59e0b]/10");
    expect(result).toContain("text-[#f59e0b]");
  });

  it("returns medium badge classes for MEDIUM", () => {
    const result = severityBg("MEDIUM");
    expect(result).toContain("bg-[#3b82f6]/10");
  });

  it("returns low badge classes for LOW", () => {
    const result = severityBg("LOW");
    expect(result).toContain("bg-[#6b7280]/10");
  });

  it("is case-insensitive", () => {
    expect(severityBg("critical")).toContain("bg-[#f44250]/10");
  });

  it("returns default classes for unknown severity", () => {
    const result = severityBg("NONE");
    expect(result).toContain("bg-white/5");
    expect(result).toContain("text-gray-400");
  });
});

// ── riskColor() ──────────────────────────────────────────────────────────────

describe("riskColor", () => {
  it("returns red hex for CRITICAL", () => {
    expect(riskColor("CRITICAL")).toBe("#f44250");
  });

  it("returns amber hex for HIGH", () => {
    expect(riskColor("HIGH")).toBe("#f59e0b");
  });

  it("returns blue hex for MEDIUM", () => {
    expect(riskColor("MEDIUM")).toBe("#3b82f6");
  });

  it("returns green hex for LOW", () => {
    expect(riskColor("LOW")).toBe("#22c55e");
  });

  it("is case-insensitive", () => {
    expect(riskColor("critical")).toBe("#f44250");
    expect(riskColor("low")).toBe("#22c55e");
  });

  it("returns gray hex for unknown level", () => {
    expect(riskColor("UNKNOWN")).toBe("#6b7280");
    expect(riskColor("")).toBe("#6b7280");
  });
});

// ── classificationLabel() ────────────────────────────────────────────────────

describe("classificationLabel", () => {
  it("returns Business Logic for business_logic", () => {
    const result = classificationLabel("business_logic");
    expect(result.label).toBe("Business Logic");
    expect(result.color).toBe("#8b5cf6");
  });

  it("returns Backward Compatibility for backward_compat", () => {
    const result = classificationLabel("backward_compat");
    expect(result.label).toBe("Backward Compatibility");
    expect(result.color).toBe("#3b82f6");
  });

  it("returns Bug Workaround for bug_workaround", () => {
    const result = classificationLabel("bug_workaround");
    expect(result.label).toBe("Bug Workaround");
    expect(result.color).toBe("#f59e0b");
  });

  it("returns Security Hardening for security", () => {
    const result = classificationLabel("security");
    expect(result.label).toBe("Security Hardening");
    expect(result.color).toBe("#f44250");
  });

  it("returns Dead Code for dead_code", () => {
    const result = classificationLabel("dead_code");
    expect(result.label).toBe("Dead Code");
    expect(result.color).toBe("#6b7280");
  });

  it("returns Uncertain for uncertain", () => {
    const result = classificationLabel("uncertain");
    expect(result.label).toBe("Uncertain");
  });

  it("handles uppercase input by normalising to lowercase", () => {
    const result = classificationLabel("Business_Logic");
    // key becomes "business_logic" after toLowerCase
    expect(result.label).toBe("Business Logic");
  });

  it("returns the raw string as label for unknown classifications", () => {
    const result = classificationLabel("custom_type");
    expect(result.label).toBe("custom_type");
    expect(result.color).toBe("#9ca3af");
  });

  it("handles empty string gracefully", () => {
    const result = classificationLabel("");
    // empty string falls through map lookup; label reflects the raw empty input
    expect(result.color).toBe("#9ca3af");
    expect(typeof result.label).toBe("string");
  });
});
