# 1. Project overview

- **Project name:** CloudWise – Cloud Service Model and Cost Advisor
- **Student:** VED PRAKASH SINGH · **Roll number:** 2500320101307
- **Problem chosen:** Problem 2 – CloudWise
- **Summary (15 words or fewer):** Recommends cloud models, compares monthly costs and simulates 24-hour auto-scaling for startups.

Built for the ABES Cloud Hackathon 2026 (Fundamental Cloud Computing, 25VA302). All prices come from the fictional ABES Cloud rate card. Nothing is really charged.

---

# 2. System parameters

| Parameter | Value |
|---|---|
| Target utilisation | 70% per instance |
| Minimum instances | 1, at every hour |
| Scale-up delay | 1 hour (a new instance serves traffic only from the next hour) |
| Billing month | 30 days = 720 hours |

**Where they are set:** `src/config/cloudConfig.js` (parameters) and `src/config/rateCard.js` (prices and capacities).

Formula used everywhere: `instances = max(1, ceiling(requests per second / (capacity × 0.7)))`.

**Scaling policy:** scale-up is delayed, scale-down is immediate, and hour 0 is a warm start. In code: available instances in hour *h* = the lowest "needed" value between hour *h − delay* and hour *h*. An hour is an **SLA breach** when available instances are fewer than needed.

---

# 3. Technical architecture

Architecture diagram (PNG): `docs/architecture.png`. The source is in `docs/architecture.mmd` and the same diagram is drawn below.

![Architecture diagram](docs/architecture.png)

```mermaid
flowchart LR
    User["User browser"] -->|HTTPS| UI
    subgraph Vercel["Vercel Hobby (free)"]
        UI["Next.js pages<br/>React + Tailwind + Recharts"]
        API["API routes (serverless)<br/>/health, /api/estimate, /api/scenarios"]
        Logic["Business logic<br/>recommendation, cost, scaling"]
        UI -->|fetch JSON| API --> Logic
    end
    API -->|"@neondatabase/serverless"| DB[("Neon Postgres<br/>scenarios table")]
    GitHub["GitHub (public repo)"] -->|push triggers deploy| Vercel
```

| Layer | Service | Runs on | Service model | Why |
|---|---|---|---|---|
| Frontend (UI) | Next.js pages | Vercel Hobby | PaaS | We upload code; Vercel manages servers, OS, TLS and scaling. |
| Backend (API) | Next.js API routes | Vercel serverless functions | PaaS (serverless) | Each request runs in a short-lived function that scales automatically. No server to manage. |
| Database | Neon Postgres | Neon free plan | PaaS (managed database) | Provider handles hosting, backups and patching. We only create a table and run queries. |
| Storage | Not needed | - | - | Scenarios are small JSON rows in Postgres. |
| Code | GitHub | github.com | SaaS | Ready-made software for version control. |

**Stateless design:** the server keeps nothing in memory or on disk. All saved data is in Neon, so restarts and redeploys lose nothing. The browser only keeps the current unsaved estimate in `sessionStorage` as a convenience.

**Deployment model:** the app is deployed on public cloud platforms.

**Folder map**

```
src/config/      cloudConfig.js, rateCard.js, trafficTemplates.js
src/services/    scalingSimulator.js, costCalculator.js, recommendationService.js,
                 estimateService.js, breakEvenService.js, mixedPlanService.js, scenarioService.js
src/lib/         validations.js, db.js, numbers.js, format.js
src/app/         pages + health/ + api/estimate + api/scenarios
src/components/  layout, common, workload, charts, recommendations, costs, simulator, scenarios
db/schema.sql    database table
tests/           unit tests (npm test)
```

---

# 4. Proof of zero cost

| Service | Plan used | Notes |
|---|---|---|
| Vercel | Hobby (free) | Project pauses at the limit; it is never billed. |
| Neon | Free | 1 GB storage, scales to zero after 5 minutes idle. |
| GitHub | Free, public repository | |
| Hugging Face (optional) | Free token, no card | Only used if `HF_TOKEN` is set. The description text is sent to Hugging Face in that case. |
| Recharts, Lucide, Tailwind, Next.js | Open source | |

No credit or debit card was entered anywhere and no paid or pay-as-you-go plan was started.

---

# 5. Scaling to 800 users

If 800 students open the app at once:

- **What fails first:** the free-plan limits, not the code. Neon's first query after idle is slower (it scales to zero after 5 minutes), and Vercel Hobby has monthly limits on function calls and bandwidth. The calculation itself is tiny (about 100 numbers per request) so CPU is not the problem.
- **Why connections do not run out:** `@neondatabase/serverless` talks to Neon over HTTPS. There is no long-lived connection pool for 800 functions to exhaust.
- **How elasticity handles it:** Vercel runs each API request in its own serverless function and starts more copies as traffic grows (scale out, scale back to zero when idle). The pages are static files served from a CDN. This is the same elasticity idea the app simulates.
- **If traffic stayed high:** the database would be the next limit. A paid plan with more compute would help, but this project does not upgrade, so on the free plan some requests would be slow or rejected once limits are reached.

---

# 6. Setup and API

## Run locally

```bash
git clone https://github.com/VEDPRAKASHSINGH20/cloudwise.git
cd cloudwise
npm install
cp .env.example .env.local      # then fill in the values below
npm test                        # unit tests
npm run dev                     # http://localhost:3000
```

On Windows PowerShell use `Copy-Item .env.example .env.local` instead of `cp`.

## Environment variables (names from `.env.example`)

| Variable | Meaning |
|---|---|
| `DATABASE_URL` | Neon connection string (Neon dashboard → Connect → pooled connection) |
| `ROLL_NO` | Your full roll number, returned by `/health` |
| `HF_TOKEN` | Optional (Bonus 4). Free Hugging Face token. Without it the plain-English box uses built-in keyword rules |
| `HF_MODEL` | Optional. Hugging Face model name (default `Qwen/Qwen2.5-7B-Instruct`) |
| `COMMIT_HASH` | Optional. Vercel sets `VERCEL_GIT_COMMIT_SHA` automatically, which is used first |

## Database

1. Sign up at neon.tech with your college email (no card is asked on the free plan).
2. Create a project and copy the connection string into `DATABASE_URL`.
3. Optional: run `db/schema.sql` in the Neon SQL Editor. The app also creates the table itself on first use.

```sql
CREATE TABLE IF NOT EXISTS scenarios (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL,
  workload        JSONB NOT NULL,
  recommendation  JSONB NOT NULL,
  costs           JSONB NOT NULL,
  scaling         JSONB NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

## Deploy to GitHub and Vercel

```bash
git init
git add .
git commit -m "Initial CloudWise commit"
git branch -M main
git remote add origin https://github.com/VEDPRAKASHSINGH20/cloudwise.git
git push -u origin main
```

1. On vercel.com sign in with GitHub (Hobby plan, never add a card) → **Add New → Project** → import the repository.
2. Add environment variables `DATABASE_URL` and `ROLL_NO`.
3. Deploy. Make sure *Automatically expose System Environment Variables* is on (default) so the commit hash appears in `/health`.
4. Commit and push often during the 48 hours so the history is steady.
5. **After the deadline do not push or redeploy.** The commit shown by `/health` must be from before it.

## Test the live deployment

```bash
curl https://cloudwise-two-rho.vercel.app/health
curl -X POST https://cloudwise-two-rho.vercel.app/api/estimate -H "Content-Type: application/json" \
  -d '{"name":"Demo","users":100,"trafficTemplate":"food-delivery","storageGb":50,"dataOutGb":20,"osControlRequired":false,"dataMustStayOnCampus":false}'
```

Open the app once a day for 7 days after the deadline so the free database does not stay asleep.

## API endpoints

| Method | Path | Purpose | Success |
|---|---|---|---|
| GET | `/health` | Liveness: `{ "roll_no", "problem": 2, "commit" }` | 200 |
| POST | `/api/estimate` | Workload in, full recommendation, costs and scaling out | 200 |
| POST | `/api/parse-workload` | Plain-English text in, workload form values out (Bonus 4) | 200 |
| POST | `/api/scenarios` | Validate, calculate and save | 201 |
| GET | `/api/scenarios` | List saved scenarios | 200 |
| GET | `/api/scenarios/{id}` | One saved scenario | 200 / 404 |
| DELETE | `/api/scenarios/{id}` | Delete a scenario | 200 / 404 |

Errors: `400` invalid JSON or malformed id, `422` invalid values (with a `details` list), `404` not found, `500` unexpected error.

### `POST /api/estimate` request

`trafficCurve` must have exactly 24 numbers. Instead, you may send `trafficTemplate` (`college-erp`, `food-delivery`, `e-commerce`, `custom`). `readyMadeSoftware` and `sharedAcrossOrganisations` are optional (default `false`).

```json
{
  "name": "College ERP",
  "users": 500,
  "trafficTemplate": "college-erp",
  "trafficCurve": [5,3,2,2,2,4,10,40,120,180,200,190,150,170,180,160,100,60,30,20,15,10,8,6],
  "storageGb": 100,
  "dataOutGb": 50,
  "osControlRequired": false,
  "dataMustStayOnCampus": true
}
```

### Response (shortened)

```json
{
  "recommendation": { "serviceModel": "PaaS", "deploymentModel": "Private", "reasons": ["..."], "warnings": [], "rulesFired": ["SVC-3", "DEP-3"] },
  "costs": {
    "options": [
      { "key": "iaas-on-demand", "label": "IaaS On-demand", "compute": 4560, "storage": 200, "transfer": 250, "total": 5010 }
    ],
    "cheapestKey": "iaas-on-demand",
    "breakEven": { "breakEvenMonth": null, "message": "..." },
    "mixedPlan": { "reservedInstances": 1, "total": 3858 }
  },
  "scaling": { "hourly": [], "slaBreachHours": [8, 9], "overProvisioningWastePercent": 44.44, "monthlySavings": 4080 },
  "summary": { "cheapestOption": "IaaS On-demand", "estimatedMonthlySavings": 4080 }
}
```

These values come from running the request above through the calculation code. The `hourly` array is left empty here to keep the example short.

### Validation error

```json
HTTP 422
{ "error": "Validation failed.", "details": [{ "field": "trafficCurve", "message": "Traffic curve must contain exactly 24 hourly values." }] }
```

## Cost assumptions (where the rate card is silent)

- Storage (₹2/GB-month) and data transfer (₹5/GB) are charged the same way for all five options, so they can be compared fairly.
- On-demand IaaS and PaaS are billed for the instances running each hour. The cheapest VM size is chosen.
- Reserved IaaS is sized for the peak hour and charged for all 720 hours at 40% off.
- "PaaS scales one instance at a time" is treated as whole-instance granularity.
- On-premise: ₹2,40,000 ÷ 36 = ₹6,666.67 per month plus ₹3,000 upkeep, per server.

## Bonus features

| Bonus | Status |
|---|---|
| Break-even chart | Implemented (cumulative cash over 60 months) |
| Mixed reserved + on-demand plan | Implemented (tries every VM size and reserved count) |
| PDF export | Implemented via the browser's *Save as PDF* on the report page |
| AI plain-English input | Implemented: Hugging Face model if `HF_TOKEN` is set, otherwise keyword rules. The Hugging Face call has not been tested; the keyword-rule path is covered by unit tests |

## Test cases

Automated: `npm test` (13 tests in `tests/services.test.js`).

| # | Input | Expected |
|---|---|---|
| 1 | 0 req/s, capacity 100 | 1 instance (minimum) |
| 2 | 70 and 71 req/s, capacity 100 | 1 and 2 instances |
| 3 | 280 and 281 req/s, capacity 400 | 1 and 2 instances |
| 4 | Flat 10 req/s, hour 5 = 500, Small VM | SLA breach hours `[5]`, fixed instances 8, fixed ₹23,040, elastic ₹2,880, saved ₹20,160, waste 83.85% |
| 5 | Same curve with hours 5 to 7 = 500 | Only hour 5 breaches. Hour 6 has 8 instances. Hour 8 drops back to 1 |
| 6 | Flat 10 req/s, 100 users, 50 GB, 20 GB out | On-demand ₹3,080, Reserved ₹1,928, PaaS ₹4,520, SaaS ₹15,200, On-premise ₹9,866.67 |
| 7 | OS control required | Service model IaaS |
| 8 | Data on campus, flat 500 req/s | Hybrid. Data on campus, flat 10 req/s gives Private |
| 9 | `trafficCurve` with 3 values | Validation fails (HTTP 422 from the API) |
| 10 | "College ERP called Campus Portal with 800 students, peak 200 requests per second, 100 GB storage and 50 GB transfer. Data must stay on campus." | users 800, template college-erp, peak 200, storage 100, transfer 50, campus true |
| 11 | "We do not need OS-level control" | OS control stays unset (negation respected) |

## Manual testing checklist

Tick these only after you have really tested them.

- [ ] `GET /health` returns my roll number, `problem: 2` and the right commit
- [ ] Workload form rejects empty fields, negative values and a non-numeric hour
- [ ] Each template fills all 24 hours and each hour can be edited
- [ ] Recommendation changes when OS control, campus and ready-made toggles change
- [ ] Cost table shows compute, storage and transfer for all five options
- [ ] Simulator shows breach hours, waste % and savings
- [ ] Save scenario → open `/scenario/{id}` in a private window → it loads
- [ ] Redeploy → saved scenarios are still there
- [ ] Delete scenario works and the link then shows "does not exist"
- [ ] Compare page highlights differences for two scenarios
- [ ] `POST /api/estimate` with bad JSON returns 400 and with a bad curve returns 422
- [ ] Plain-English box fills the form and I can still edit every value
- [ ] Export PDF produces a report without the sidebar
- [ ] Layout works on a phone

---

# 7. Important links

- Live demo: https://cloudwise-two-rho.vercel.app/
- Health: https://cloudwise-two-rho.vercel.app/health
- GitHub repository: https://github.com/VEDPRAKASHSINGH20/cloudwise
- Demo video (2 to 3 minutes): [ADD LINK]

---

# 8. Declaration

I declare that this work is my own individual work, done within the 48 hours, and that I can explain every part of it.

**AI tools used:** Claude (Anthropic) was used to generate and explain code, which I then read, tested and modified.