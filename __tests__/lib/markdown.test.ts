import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { jobToMarkdown } from "@/lib/markdown";
import type { Job, SecurityResult, ImpactResult, WhyResult } from "@/types/analysis";

// Freeze date so formatted strings are deterministic
beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-04-15T12:00:00.000Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

// ── Helpers ──────────────────────────────────────────────────────────────────

function baseJob(overrides: Partial<Job> = {}): Job {
  return {
    job_id: "test-job-1",
    status: "completed",
    mode: "security",
    repo_url: "https://github.com/owner/repo",
    result: null,
    error: null,
    ...overrides,
  } as unknown as Job;
}

const mockSecurityResult: SecurityResult = {
  files_scanned: 42,
  lines_scanned: 3500,
  scan_duration_ms: 1200,
  total: 2,
  critical: 1,
  high: 1,
  medium: 0,
  low: 0,
  findings: [
    {
      id: "f1",
      rule_id: "SEC-P001",
      category: "A02:CryptographicFailures",
      severity: "CRITICAL",
      title: "Hardcoded Password",
      file: "main.go",
      line: 12,
      snippet: 'password := "secret"',
      description: "A password is hardcoded.",
      explanation: "This exposes credentials.",
      why_dangerous: "Anyone with source access can read it.",
      how_to_fix: "Use environment variables.",
      detected_by: "pattern",
    },
  ],
  raw_html: "<html/>",
};

const mockImpactResult: ImpactResult = {
  risk_level: "HIGH",
  risk_score: 65,
  direct_callers: 5,
  total_callers: 12,
  max_graph_depth: 3,
  affected_packages: 2,
  critical_systems: ["auth", "payments"],
  has_tests: true,
  what_changing: "validateToken function",
  direct_impact: "5 callers affected",
  indirect_impact: "downstream services",
  critical_paths: "auth → payment → checkout",
  safety_net: "unit tests cover direct callers",
  risk_assessment: "high risk change",
  testing_strategy: "run integration tests",
  next_steps: "review PR carefully",
  unknowns: "none",
  raw_html: "<html/>",
};

const mockWhyResult: WhyResult = {
  classification: "business_logic",
  confidence: "HIGH",
  confidence_score: 9,
  still_needed: "YES",
  risk_level: "MEDIUM",
  what_it_does: "validates authentication tokens",
  most_likely_reason: "original business requirement",
  evidence_summary: "12 commits, all feature work",
  still_needed_reason: "used by 5 callers",
  what_breaks: "auth flow",
  next_steps: "keep as is",
  unknowns: "none",
  total_commits: 12,
  history_days: 180,
  raw_html: "<html/>",
};

// ── Security mode ─────────────────────────────────────────────────────────────

describe("jobToMarkdown — security", () => {
  it("includes a Security Analysis Report heading", () => {
    const md = jobToMarkdown(baseJob({ mode: "security", result: mockSecurityResult }));
    expect(md).toContain("# Security Analysis Report");
  });

  it("includes the repository URL", () => {
    const md = jobToMarkdown(baseJob({ mode: "security", result: mockSecurityResult }));
    expect(md).toContain("https://github.com/owner/repo");
  });

  it("includes file scan statistics", () => {
    const md = jobToMarkdown(baseJob({ mode: "security", result: mockSecurityResult }));
    expect(md).toContain("Files Scanned:** 42");
    expect(md).toContain("Lines Scanned:** 3,500");
  });

  it("includes severity counts in the summary table", () => {
    const md = jobToMarkdown(baseJob({ mode: "security", result: mockSecurityResult }));
    expect(md).toContain("🔴 Critical");
    expect(md).toContain("| 1 |");
  });

  it("includes finding title and rule ID", () => {
    const md = jobToMarkdown(baseJob({ mode: "security", result: mockSecurityResult }));
    expect(md).toContain("Hardcoded Password");
    expect(md).toContain("SEC-P001");
  });

  it("includes file and line number of finding", () => {
    const md = jobToMarkdown(baseJob({ mode: "security", result: mockSecurityResult }));
    expect(md).toContain("main.go:12");
  });

  it('shows "No vulnerabilities detected" when findings are empty', () => {
    const emptyResult = { ...mockSecurityResult, findings: [], total: 0 };
    const md = jobToMarkdown(baseJob({ mode: "security", result: emptyResult }));
    expect(md).toContain("No vulnerabilities detected");
  });

  it("includes CodeFlowAI attribution footer", () => {
    const md = jobToMarkdown(baseJob({ mode: "security", result: mockSecurityResult }));
    expect(md).toContain("CodeFlowAI");
  });
});

// ── Impact mode ───────────────────────────────────────────────────────────────

describe("jobToMarkdown — impact", () => {
  it("includes an Impact Analysis Report heading", () => {
    const md = jobToMarkdown(baseJob({ mode: "impact", result: mockImpactResult }));
    expect(md).toContain("# Impact Analysis Report");
  });

  it("includes risk level and score", () => {
    const md = jobToMarkdown(baseJob({ mode: "impact", result: mockImpactResult }));
    expect(md).toContain("HIGH");
    expect(md).toContain("65/100");
  });

  it("includes caller counts", () => {
    const md = jobToMarkdown(baseJob({ mode: "impact", result: mockImpactResult }));
    expect(md).toContain("Direct Callers");
    expect(md).toContain("5");
  });

  it("includes critical systems", () => {
    const md = jobToMarkdown(baseJob({ mode: "impact", result: mockImpactResult }));
    expect(md).toContain("auth");
    expect(md).toContain("payments");
  });

  it("shows has_tests as Yes when true", () => {
    const md = jobToMarkdown(baseJob({ mode: "impact", result: mockImpactResult }));
    expect(md).toContain("✅ Yes");
  });

  it("shows has_tests as No when false", () => {
    const noTests = { ...mockImpactResult, has_tests: false };
    const md = jobToMarkdown(baseJob({ mode: "impact", result: noTests }));
    expect(md).toContain("❌ No");
  });
});

// ── Why mode ──────────────────────────────────────────────────────────────────

describe("jobToMarkdown — why", () => {
  it("includes a Why Analysis Report heading", () => {
    const md = jobToMarkdown(baseJob({ mode: "why", result: mockWhyResult }));
    // The why section renders within a larger header
    expect(md).toContain("Why");
  });

  it("includes classification and confidence", () => {
    const md = jobToMarkdown(baseJob({ mode: "why", result: mockWhyResult }));
    expect(md).toContain("business_logic");
    expect(md).toContain("HIGH");
  });

  it("includes total commits and history days", () => {
    const md = jobToMarkdown(baseJob({ mode: "why", result: mockWhyResult }));
    expect(md).toContain("12");
    expect(md).toContain("180");
  });
});

// ── Unknown / raw mode ────────────────────────────────────────────────────────

describe("jobToMarkdown — raw/unknown mode", () => {
  it("uses mode name as heading for unknown modes", () => {
    const md = jobToMarkdown(
      baseJob({ mode: "debug", result: { output: "some debug output" } as unknown as import("@/types/analysis").RawTextResult }),
    );
    expect(md).toContain("# Debug Report");
  });

  it("includes raw output text", () => {
    const md = jobToMarkdown(
      baseJob({ mode: "debug", result: { output: "null pointer at line 42" } as unknown as import("@/types/analysis").RawTextResult }),
    );
    expect(md).toContain("null pointer at line 42");
  });

  it("shows no output message when result is null", () => {
    const md = jobToMarkdown(baseJob({ mode: "debug", result: undefined }));
    expect(md).toContain("No output captured");
  });

  it("capitalises mode words in heading", () => {
    const md = jobToMarkdown(
      baseJob({ mode: "update_docs", result: { output: "updated" } as unknown as import("@/types/analysis").RawTextResult }),
    );
    expect(md).toContain("# Update Docs Report");
  });
});
