# Terrace & Co. — Real Estate AI Lead Desk

A full-stack agency demo that turns property enquiries into a prioritized, explainable agent handoff. It extends your real estate and AI automation interests with a visible pipeline, SQLite persistence, matching, routing, and an optional Gemini insight step.

## What it demonstrates

- Browse sample listings and submit a buy/rent enquiry.
- Validate and persist leads in SQLite; score urgency and route to a sample agent.
- Match the stated budget and property preferences against sample listings.
- Generate a concise, non-identifying agent handoff. Without a Gemini key, the app uses a clearly labelled rules-based demo summary.
- Keep the lead’s contact details out of the AI request.
- Require a human approval step before any outbound contact; this demo never sends messages.
- Importable n8n webhook scaffold at `workflows/lead-intake.json`.

All property listings and people are fictional demo data. This is not a production CRM and should not be used for real applicant or customer data without access controls, consent, retention rules, and a production privacy review.

## Run locally

Requires Node.js 22 or newer and npm.

```sh
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:3102`. The database is created in `data/`.

To try Gemini insight generation, add your own `GEMINI_API_KEY` to `.env`. The server sends only structured preferences (intent, area, budget, timeline, property type, bedrooms, and matching sample property); it does not send name, email, phone, or free-text notes. Keep the key private and never commit `.env`.

## API overview

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Check the server |
| GET | `/api/overview` | Listings, lead pipeline, workflow activity, and metrics |
| POST | `/api/leads` | Validate, score, match, and route a lead |
| POST | `/api/leads/:id/approve` | Record a human approval for the next step |

## Workflow policy

Rules decide priority and assignment so the result is consistent and explainable. Optional AI provides a handoff summary; it does not set pricing, promise availability, make eligibility decisions, or contact leads. Agents review the output before taking action.

## Netlify deployment

The site publishes from `public/`; `/api/*` routes run as Netlify Functions and keep demo workflow state in Netlify Blobs. Submitted names, email addresses, and phone numbers are discarded before any lead is stored. The hosted demo uses its rules-based insight mode; no Gemini key is required. This is a public portfolio demo, not a secured CRM. Do not submit real contact details or connect it to real customer records.
