# Voice Review Desk

A full-stack portfolio dashboard inspired by the Loan Payment Voice Agent. It reproduces pending-payment and ledger-timeout scenarios with synthetic fixtures and runs independently of the original voice backend. Audio playback uses browser text-to-speech.

**GitHub:** [voice-review-dashboard](https://github.com/gireeshvuyyuru501-design/voice-review-dashboard)
**Live demo:** [Voice Review Desk on Vercel](https://voice-review-dashboard.vercel.app). The live app retained an escalation decision and its timestamp after reload using Neon Postgres.

## Screenshots

| Successful lookup | Timeout before review |
| --- | --- |
| ![Payment pending and session resolved](screenshots/successful-lookup.png) | ![Timeout transcript, tool trace, and review handoff](screenshots/timeout-before-review.png) |

**Escalation after reload:** ![Saved escalation and timestamp](screenshots/escalated-after-reload.png)

## Run locally

Use Node.js 24 LTS. From the folder containing `package.json`, run:

```powershell
npm ci
npm test
npm run build
npm run dev
```

Open http://localhost:3000. The local database is SQLite. `npm test` runs the session and decision persistence tests.

## Demo walkthrough

1. Click **Run successful lookup** and show the pending payment, tool result, and resolved status.
2. Click **Simulate ledger timeout** and show the transcript, tool trace, and review handoff.
3. Click **Escalate case**, then reload the page and show the saved decision and unchanged timestamp.

No walkthrough video is included. To record a 60–90 second clip manually, open http://localhost:3000, start screen recording, click **Simulate ledger timeout**, pause briefly on the transcript/tool trace/review handoff, click **Escalate case**, reload the same tab, and finish on the audit history showing the saved escalation and timestamp.

## Synthetic data

All payment and call details are fabricated demo fixtures. The successful scenario displays a synthetic $325 pending payment (`DEMO-PMT-001`); the timeout scenario simulates an unavailable ledger and routes the call to review (`DEMO-POLICY-02`). No real customer, loan, or payment data is used. Keep any Postgres database dedicated to this synthetic data.

## GitHub and Vercel

Import the repository into Vercel as a Next.js project and select Node.js 24. Provision a dedicated Postgres database and set the server-side `DATABASE_URL` environment variable to its pooled TLS connection string before deploying. The application creates its table on first use, so the demo database role needs schema-creation and read/write permissions. Redeploy after changing environment variables and rerun the demo walkthrough on the deployed URL.

To exercise Postgres locally, set `DATABASE_URL` in `.env.local` before running the dev server. Never commit credentials. The browser remembers session IDs and retrieves session data from the API after reload. The app has no reviewer authentication and is intended only as a portfolio demo using synthetic data.

## Stack

Next.js App Router, React, TypeScript, Node.js route handlers, Postgres on Vercel, local SQLite, browser speech synthesis, and GitHub Actions.
