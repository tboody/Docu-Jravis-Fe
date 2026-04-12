export type AnalysisMode = "security" | "impact" | "why" | "debug" | "explain" | "update_docs" | "write_docs";

export type JobStatus = "pending" | "cloning" | "running" | "completed" | "failed";

// ── Security ────────────────────────────────────────────────────────────────

export interface SecurityFinding {
  id: string;
  rule_id: string;
  category: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  title: string;
  file: string;
  line: number;
  snippet: string;
  description: string;
  explanation: string;
  why_dangerous: string;
  how_to_fix: string;
  detected_by: string;
}

export interface SecurityResult {
  files_scanned: number;
  lines_scanned: number;
  scan_duration_ms: number;
  total: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  findings: SecurityFinding[];
  raw_html: string;
}

// ── Impact ───────────────────────────────────────────────────────────────────

export interface ImpactResult {
  risk_level: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  risk_score: number;
  direct_callers: number;
  total_callers: number;
  max_graph_depth: number;
  affected_packages: number;
  critical_systems: string[];
  has_tests: boolean;
  what_changing: string;
  direct_impact: string;
  indirect_impact: string;
  critical_paths: string;
  safety_net: string;
  risk_assessment: string;
  testing_strategy: string;
  next_steps: string;
  unknowns: string;
  raw_html: string;
}

// ── Why ──────────────────────────────────────────────────────────────────────

export interface WhyResult {
  classification: string;
  confidence: string;
  confidence_score: number;
  still_needed: "YES" | "UNCERTAIN" | "POSSIBLY_NOT";
  risk_level: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  what_it_does: string;
  most_likely_reason: string;
  evidence_summary: string;
  still_needed_reason: string;
  what_breaks: string;
  next_steps: string;
  unknowns: string;
  total_commits: number;
  history_days: number;
  raw_html: string;
}

// ── Explain ──────────────────────────────────────────────────────────────────

export interface CommitChange {
  file: string;
  status: "added" | "modified" | "deleted";
  additions: number;
  deletions: number;
  changes: number;
}

export interface ExplainResult {
  output?: string;
  commit_hash?: string;
  commit_short_hash?: string;
  author?: string;
  author_email?: string;
  commit_date?: string;
  commit_message?: string;
  summary?: string;
  motivation?: string;
  what_changed?: string;
  files_changed?: CommitChange[];
  total_files?: number;
  total_additions?: number;
  total_deletions?: number;
  impact_assessment?: string;
  related_issues?: string;
  key_insights?: string;
  next_steps?: string;
  raw_html?: string;
}

export interface RawTextResult {
  output: string;
}

// ── Job ──────────────────────────────────────────────────────────────────────

export interface Job {
  job_id: string;
  status: JobStatus;
  mode: AnalysisMode;
  repo_url: string;
  error?: string;
  result?: SecurityResult | ImpactResult | WhyResult | ExplainResult | RawTextResult;
}

export interface ProgressEvent {
  type: "log" | "status" | "done" | "ping";
  text?: string;
  status?: string;
}

export interface AnalysisOptions {
  target?: string;
  from_date?: string;
  to_date?: string;
  bug_description?: string;
  commit_hash?: string;
  question?: string;
  // update-docs: comma-separated file names or "all"
  docs_files?: string;
  custom_prompt?: string;
  // write-docs: comma-separated topics
  docs_topics?: string;
}

export interface AnalysisRequest {
  repo_url: string;
  mode: AnalysisMode;
  options?: AnalysisOptions;
  api_key?: string;
  github_token?: string;
}
