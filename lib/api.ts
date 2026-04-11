import type { AnalysisRequest, Job, ProgressEvent } from "@/types/analysis";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export async function startAnalysis(req: AnalysisRequest): Promise<Job> {
  const res = await fetch(`${BASE}/api/v1/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail ?? "Failed to start analysis");
  }
  return res.json();
}

export async function getJob(jobId: string): Promise<Job> {
  const res = await fetch(`${BASE}/api/v1/jobs/${jobId}`);
  if (!res.ok) throw new Error("Job not found");
  return res.json();
}

export async function pushReport(
  jobId: string,
  githubToken: string,
  markdownContent: string,
): Promise<{ pr_url: string; file_path: string; branch: string }> {
  const res = await fetch(`${BASE}/api/v1/jobs/${jobId}/push-to-repo`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ github_token: githubToken, markdown_content: markdownContent }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail ?? "Failed to push report");
  }
  return res.json();
}

export function streamJobProgress(
  jobId: string,
  onEvent: (evt: ProgressEvent) => void,
  onDone: () => void,
): EventSource {
  const es = new EventSource(`${BASE}/api/v1/jobs/${jobId}/stream`);
  es.onmessage = (e) => {
    const data: ProgressEvent = JSON.parse(e.data);
    onEvent(data);
    if (data.type === "done") {
      es.close();
      onDone();
    }
  };
  es.onerror = () => {
    es.close();
    onDone();
  };
  return es;
}
