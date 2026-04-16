import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { startAnalysis, getJob, pushReport, streamJobProgress } from "@/lib/api";

// ── fetch mock helpers ───────────────────────────────────────────────────────

function mockFetchOk(body: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve(body),
    }),
  );
}

function mockFetchError(status: number, detail: string) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: false,
      statusText: "Error",
      json: () => Promise.resolve({ detail }),
      status,
    }),
  );
}

function mockFetchErrorNoJson(status: number, statusText: string) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: false,
      statusText,
      json: () => Promise.reject(new Error("not json")),
      status,
    }),
  );
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_URL", "http://localhost:8000");
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

// ── startAnalysis() ──────────────────────────────────────────────────────────

describe("startAnalysis", () => {
  it("POSTs to /api/v1/analyze and returns the job", async () => {
    const job = { job_id: "abc-123", status: "pending", mode: "security" };
    mockFetchOk(job);

    const result = await startAnalysis({
      repo_url: "https://github.com/owner/repo",
      mode: "security",
      options: { target: "." },
    });

    expect(result).toEqual(job);
    const fetchMock = vi.mocked(fetch);
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/analyze",
      expect.objectContaining({
        method: "POST",
        headers: { "Content-Type": "application/json" },
      }),
    );
  });

  it("throws with detail message on error response", async () => {
    mockFetchError(422, "Only GitHub / GitLab URLs are supported.");

    await expect(
      startAnalysis({
        repo_url: "https://example.com/repo",
        mode: "security",
        options: { target: "." },
      }),
    ).rejects.toThrow("Only GitHub / GitLab URLs are supported.");
  });

  it("throws with statusText when error body is not JSON", async () => {
    mockFetchErrorNoJson(503, "Service Unavailable");

    await expect(
      startAnalysis({
        repo_url: "https://github.com/owner/repo",
        mode: "security",
        options: { target: "." },
      }),
    ).rejects.toThrow("Service Unavailable");
  });
});

// ── getJob() ─────────────────────────────────────────────────────────────────

describe("getJob", () => {
  it("GETs /api/v1/jobs/:id and returns the job", async () => {
    const job = { job_id: "abc-123", status: "completed" };
    mockFetchOk(job);

    const result = await getJob("abc-123");

    expect(result).toEqual(job);
    const fetchMock = vi.mocked(fetch);
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/jobs/abc-123",
    );
  });

  it("throws when job is not found", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 404 }),
    );

    await expect(getJob("missing-id")).rejects.toThrow("Job not found");
  });
});

// ── pushReport() ─────────────────────────────────────────────────────────────

describe("pushReport", () => {
  it("POSTs to /api/v1/jobs/:id/push-to-repo and returns pr_url", async () => {
    const response = {
      pr_url: "https://github.com/owner/repo/pull/1",
      file_path: "documentation/security.md",
      branch: "docs/security-report",
    };
    mockFetchOk(response);

    const result = await pushReport("abc-123", "ghp_token", "# Report");

    expect(result.pr_url).toBe("https://github.com/owner/repo/pull/1");
    expect(result.branch).toBe("docs/security-report");
    const fetchMock = vi.mocked(fetch);
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/jobs/abc-123/push-to-repo",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("throws with detail on error", async () => {
    mockFetchError(500, "Failed to create PR");

    await expect(pushReport("abc-123", "ghp_token", "# Report")).rejects.toThrow(
      "Failed to create PR",
    );
  });
});

// ── streamJobProgress() ──────────────────────────────────────────────────────

describe("streamJobProgress", () => {
  it("calls onEvent for each message and onDone when done event received", () => {
    const events: unknown[] = [];
    const onEvent = vi.fn((e) => events.push(e));
    const onDone = vi.fn();

    // Minimal EventSource mock
    let messageHandler: ((e: MessageEvent) => void) | null = null;
    let errorHandler: (() => void) | null = null;
    const closeMock = vi.fn();

    const EventSourceMock = vi.fn().mockImplementation(() => ({
      set onmessage(handler: (e: MessageEvent) => void) {
        messageHandler = handler;
      },
      set onerror(handler: () => void) {
        errorHandler = handler;
      },
      close: closeMock,
    }));

    vi.stubGlobal("EventSource", EventSourceMock);

    streamJobProgress("abc-123", onEvent, onDone);

    // Simulate log event
    messageHandler!({
      data: JSON.stringify({ type: "log", text: "scanning..." }),
    } as MessageEvent);

    expect(onEvent).toHaveBeenCalledWith({ type: "log", text: "scanning..." });
    expect(onDone).not.toHaveBeenCalled();

    // Simulate done event — should close stream and call onDone
    messageHandler!({
      data: JSON.stringify({ type: "done", status: "completed" }),
    } as MessageEvent);

    expect(onDone).toHaveBeenCalledOnce();
    expect(closeMock).toHaveBeenCalledOnce();

    vi.unstubAllGlobals();
  });

  it("calls onDone and closes on error", () => {
    const onDone = vi.fn();
    let errorHandler: (() => void) | null = null;
    const closeMock = vi.fn();

    const EventSourceMock = vi.fn().mockImplementation(() => ({
      set onmessage(_h: unknown) {},
      set onerror(handler: () => void) {
        errorHandler = handler;
      },
      close: closeMock,
    }));

    vi.stubGlobal("EventSource", EventSourceMock);
    streamJobProgress("abc-123", vi.fn(), onDone);

    errorHandler!();

    expect(onDone).toHaveBeenCalledOnce();
    expect(closeMock).toHaveBeenCalledOnce();

    vi.unstubAllGlobals();
  });

  it("opens stream at correct URL", () => {
    const EventSourceMock = vi.fn().mockImplementation(() => ({
      set onmessage(_h: unknown) {},
      set onerror(_h: unknown) {},
      close: vi.fn(),
    }));
    vi.stubGlobal("EventSource", EventSourceMock);

    streamJobProgress("job-xyz", vi.fn(), vi.fn());

    expect(EventSourceMock).toHaveBeenCalledWith(
      "http://localhost:8000/api/v1/jobs/job-xyz/stream",
    );

    vi.unstubAllGlobals();
  });
});
