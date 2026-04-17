# Docu-Jarvis Frontend

Next.js web interface for [Docu-Jarvis](https://github.com/tboody/CodeFlowAI-AutoDoc) — an AI-powered code analysis and documentation platform powered by Claude AI.

---

## Overview

The frontend provides a browser-based UI for all Docu-Jarvis analysis modes. It communicates with the [Python FastAPI backend](https://github.com/tboody/Docu-Jarvis-Be) via REST and Server-Sent Events (SSE) to stream real-time analysis progress.

---

## Pages

| Route | Description |
|---|---|
| `/` | Home — choose an analysis mode |
| `/analyze` | Configure and submit an analysis job |
| `/results/[jobId]` | Live-streaming results page with mode-specific views |
| `/settings` | Configure backend URL and preferences |

---

## Analysis Modes

| Mode | Description |
|---|---|
| **Security Scan** | OWASP Top 10 vulnerability detection with severity breakdown |
| **Impact Analysis** | Blast-radius analysis — what breaks if you change X? |
| **Why Analysis** | Git-history archaeology — why does this code exist? |
| **Debug** | Find which commit introduced a bug across a date range |
| **Explain Commit** | Interactive AI conversation about a specific commit |
| **Write Docs** | Generate documentation topics from the codebase |
| **Update Docs** | Refresh existing documentation to reflect code changes |
| **Check Staging** | Review staged changes against configured code standards |

---

## Tech Stack

- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Charts:** Recharts (`RiskGauge`, `SeverityBar` components)
- **Animations:** Framer Motion
- **Icons:** Lucide React
- **Streaming:** Native `EventSource` / SSE for real-time terminal output

---

## Getting Started

### Prerequisites

- Node.js 18+
- The [Docu-Jarvis backend](https://github.com/tboody/Docu-Jarvis-Be) running on `http://localhost:8000`

### Install & Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Environment

Create a `.env.local` file if you need to override the default backend URL:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
```

---

## Project Structure

```
app/
  page.tsx              # Home — mode selection
  analyze/page.tsx      # Analysis configuration form
  results/[jobId]/      # Live results viewer
  settings/page.tsx     # Settings page
components/
  charts/               # RiskGauge, SeverityBar
  results/              # Mode-specific result renderers
  ui/                   # Badge, Button, Card, TerminalStream
lib/
  api.ts                # Backend API client
  markdown.ts           # Markdown rendering helpers
  utils.ts              # Shared utilities
types/
  analysis.ts           # Shared TypeScript types
```

---

## Building for Production

```bash
npm run build
npm start
```
