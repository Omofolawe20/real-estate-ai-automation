# Terrace & Co. — Real Estate AI Lead Desk

- **Component:** Real estate agency lead desk demo
- **Owner:** Olabobola Omofolawe Isaac
- **Live website:** [Open the Terrace & Co. demo](https://real-estate-ai-automation-pt22.netlify.app/)
- **GitHub repository:** [real-estate-ai-automation](https://github.com/Omofolawe20/real-estate-ai-automation)
- **Status:** Public demo deployed on Netlify; pushes to `main` trigger new deployments
- **Storage:** Netlify Functions + Netlify Blobs when hosted; Express + SQLite when run locally
- **Access model:** Public listings, lead submission API and agency dashboard. Hosted demo records are visible to site visitors.

Terrace & Co. demonstrates a property enquiry workflow: validate preferences, score the enquiry, match sample listings, route the lead to a sample agent and prepare a rules-based handoff for human review. All listings and agents are fictional. The hosted site does not send messages or use an AI provider.

> Use fictional contact details only. The hosted API discards submitted name, email and phone before storing a lead. Property preferences such as area, budget, timeline and property type are stored in the public demo record and shown in the public agency dashboard. Do not submit real customer enquiries or confidential preferences.

---

## Contents

1. [What the demo covers](#1-what-the-demo-covers)
2. [How the hosted app works](#2-how-the-hosted-app-works)
3. [Lead workflow and rules](#3-lead-workflow-and-rules)
4. [API routes](#4-api-routes)
5. [AI behaviour](#5-ai-behaviour)
6. [How it was built](#6-how-it-was-built)
7. [Run it locally](#7-run-it-locally)
8. [Deployment and configuration](#8-deployment-and-configuration)
9. [Data boundaries and known gaps](#9-data-boundaries-and-known-gaps)
10. [Files](#10-files)
11. [Troubleshooting](#11-troubleshooting)

---

## 1. What the demo covers

- Browse four fictional listings with sample areas, types, prices and bedroom counts.
- Submit a buy or rent enquiry with a budget, preferred area, property type and timeline.
- Calculate an explainable priority score and assign a sample agent based on area.
- Match an enquiry to a sample property, with a nearest-affordable fallback when no exact match is found.
- Review lead status, score, match, rules-based insight and workflow events in the agency dashboard.
- Record a human approval for the next step. Approval only changes the demo status; it sends no contact.
- Import the n8n scaffold at `workflows/lead-intake.json`.

## 2. How the hosted app works

```mermaid
flowchart LR
  Visitor[Website visitor] --> UI[Listings, enquiry form and agency desk]
  UI -->|JSON requests| Fn[Netlify Function: api]
  Fn -->|read and write demo state| Blobs[(Netlify Blobs)]
  Blobs --> Fn
  Fn --> UI
```

The static site is served from `public/`. A Netlify Function handles `/api/*` and stores leads and workflow events in Netlify Blobs. Anyone can load the public overview and view saved demo preferences; there is no staff sign-in. Contact fields are checked during submission but replaced with generic values before the hosted function saves the lead.

## 3. Lead workflow and rules

1. The browser submits the enquiry fields to `POST /api/leads`.
2. The API checks required fields, email format, budget and buy/rent intent.
3. A rules-based score starts at 25 points and adds points for timeline, a positive budget, buy intent and a specific area; the score is capped at 95.
4. Scores of 70 or higher are `Priority`; scores of 50–69 are `Active`; lower scores are `Nurture`.
5. The API selects a sample agent based on the area and matches an affordable listing. If no exact area/type match exists, it chooses the closest affordable listing.
6. A rules-based handoff note and workflow events are saved. An agent can use the dashboard approval action to change the lead status.

The deployed state is stored as JSON. Netlify Blobs supports persistent storage but does not provide relational queries or transaction locking; overlapping updates can overwrite each other. This demo is not a production CRM.

## 4. API routes

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/health` | Function health check |
| GET | `/api/overview` | Listings, recent leads, events and metrics |
| POST | `/api/leads` | Validate, score, match and route a demo enquiry |
| POST | `/api/leads/:id/approve` | Record human approval for a demo follow-up step |

## 5. AI behaviour

The hosted version currently uses a deterministic rules-based insight. It does not call Gemini and does not require an API key. The local Express server can optionally call Gemini when `GEMINI_API_KEY` is configured; that local request is limited to structured preferences and the matching sample property, and excludes name, email, phone and free-text notes. A Gemini-generated summary is advisory and cannot contact a lead or make availability promises.

## 6. How it was built

1. Built the public-facing sample property listings, enquiry form and agency desk using HTML, CSS and browser JavaScript.
2. Created an Express API and SQLite schema for local leads and workflow events.
3. Added validation, explainable lead scoring, agent assignment and property matching on the server.
4. Implemented a hosted Netlify Function with Netlify Blobs persistence and a rules-only handoff mode.
5. Removed submitted contact details from hosted lead records and added a demo data disclosure in the form.
6. Added the n8n workflow scaffold and GitHub-to-Netlify deployment configuration.

**Stack:** HTML, CSS, vanilla JavaScript, Node.js 22+, Express, `better-sqlite3` (local mode), Netlify Functions, Netlify Blobs, optional Gemini support in local mode and an n8n JSON scaffold.

## 7. Run it locally

Requires Node.js 22 or newer and npm.

```sh
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:3102`. Local mode creates `data/realty.sqlite`. It stores submitted contact details in the local database, so use fictional details and keep the database private.

To enable the optional local Gemini insight, add a valid `GEMINI_API_KEY` to `.env`. Do not commit `.env`. The hosted site does not use this key or provider.

## 8. Deployment and configuration

Netlify publishes `public/` and routes the API to `netlify/functions/api.mjs`. The live site is connected to the repository's `main` branch. Netlify Blobs persists hosted leads and events between deployments.

The deployed dashboard and API are public. Submitted contact details are discarded, but preferences such as area, budget, intent, timeline, property type and bedrooms remain visible in the shared demo state. The `workflows/lead-intake.json` file is an importable scaffold only; it is not an active workflow.

## 9. Data boundaries and known gaps

- All properties and sample agents are fictional.
- The hosted overview exposes saved enquiry preferences and events to any visitor; there is no authentication or private staff view.
- Local SQLite mode retains contact details; the hosted function does not.
- Hosted AI is rules-based; optional Gemini use is available only in local mode unless a future deploy configures a provider.
- No enquiry email, SMS or other follow-up is sent. Human approval only changes status and logs an event.
- Netlify Blobs is not a relational database. Use a database with access controls and appropriate transactional behaviour before accepting real leads.
- Do not use this public demo for real customer or applicant records.

## 10. Files

| File | Purpose |
|---|---|
| `public/index.html` | Listings, enquiry form and agency dashboard structure |
| `public/styles.css` | Responsive real estate layout and visual styles |
| `public/app.js` | Form submission, API calls and dashboard rendering |
| `server.js` | Local Express and SQLite implementation, including optional local Gemini insight |
| `netlify/functions/api.mjs` | Hosted rules-based API and demo persistence |
| `netlify.toml` | Publish directory and Netlify Function settings |
| `workflows/lead-intake.json` | Importable n8n workflow scaffold |
| `.env.example` | Local port and optional Gemini configuration example |

## 11. Troubleshooting

| What you see | Check |
|---|---|
| Listings do not appear locally | Start the server with `npm run dev` and open port 3102. |
| Hosted listings load but submission fails | Check Netlify Function logs for `api` and inspect the request validation message. |
| AI mode says “rules demo” | This is expected on the hosted app; Gemini is only used by local `server.js` when configured. |
| A saved lead has no contact fields | This is intentional hosted behaviour; contact details are not retained. |
| Local data is missing | Local SQLite uses `data/realty.sqlite`; hosted state lives separately in Netlify Blobs. |
