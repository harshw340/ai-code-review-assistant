# AI Code Review Assistant

A full-stack web application where you register, create projects, paste source code into a Monaco editor, and get a structured AI review: quality score (0-100), code explanation, readability issues, performance suggestions, best practices and an optimized version with a side-by-side diff. Every review is persisted and browsable in history.

Built with the MERN stack per the project HLD/LLD document:

| Layer | Technology |
|---|---|
| Frontend | React 19 (Vite), Tailwind CSS 4, Monaco Editor (+ DiffEditor), React Router 7, Axios |
| Backend | Node.js, Express, layered design (routes -> controllers -> services -> models) |
| Database | MongoDB (Mongoose) - users, projects, reviews |
| AI | Gemini API (`@google/genai`), JSON-mode output, prompt-injection delimited prompts |
| Auth | JWT (7 day expiry) + bcryptjs password hashing |
| Testing | Vitest + Supertest + mongodb-memory-server (35 tests), Gemini mocked |

## Features

- FR1: register and log in with email and password (JWT, hashed passwords)
- FR2: create, list, rename and delete projects (deleting a project cascades its reviews)
- FR3: write or paste code in Monaco, choose JavaScript, Python, Java, C++ or C
- FR4: one-click AI review rendered as a dashboard: score ring, explanation, three suggestion groups, optimized code in a diff/original/optimized view with copy button
- FR5: review history, filterable by project, paginated
- Dashboard: total projects, total reviews, average score, five most recent reviews

## Repository layout

```
server/                 Express API
  src/config/           env.js (validated env), db.js (Mongo + dev in-memory fallback)
  src/models/           User.js, Project.js, Review.js (Mongoose schemas + indexes)
  src/routes/           auth, projects, reviews, dashboard (mounted in index.js)
  src/controllers/      parse request -> call service -> shape response
  src/services/         auth, project, review, gemini (AI + demo mode), dashboard
  src/middleware/       auth (JWT), validate (zod), rateLimit, errorHandler
  src/utils/            ApiError, asyncHandler, prompt, validateReview (output hardening)
  tests/                Vitest + Supertest suite (35 tests)
client/                 React SPA (Vite)
  src/api/              axios instance (JWT interceptor), endpoint modules
  src/context/          AuthContext (session), ToastContext (notifications)
  src/components/       Layout, ProjectCard, ScoreRing, SuggestionList, CodeEditor, ...
  src/pages/            Login, Register, Dashboard, Projects, ProjectDetail, EditorPage, ReviewPage, HistoryPage, NotFound
```

## Quick start (zero setup)

Prerequisite: Node.js 18+.

```bash
# 1. Start the API - with no .env it auto-starts an in-memory MongoDB and
#    runs in DEMO MODE (local mock reviews, no Gemini key needed)
cd server
npm install
npm run dev                # http://localhost:5000

# 2. In a second terminal - the SPA, with /api proxied to :5000
cd ../client
npm install
npm run dev                # http://localhost:5173
```

Register an account in the browser and go. Reviews will be clearly labelled "Demo mode" until you add a Gemini key.

## Environment variables

### server/.env (copy from server/.env.example)

| Variable | Required | Notes |
|---|---|---|
| `PORT` | no | default 5000 |
| `NODE_ENV` | no | `production` enables fail-fast validation |
| `MONGO_URI` | **yes in prod** | empty in dev = in-memory MongoDB (data resets on restart) |
| `JWT_SECRET` | **yes in prod** | generate: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN` | no | default `7d` |
| `GEMINI_API_KEY` | no | empty = demo mode with mock reviews |
| `GEMINI_MODEL` | no | copy the exact ID from https://aistudio.google.com/rate-limit (IDs change over time) |
| `GEMINI_TIMEOUT_MS` | no | default 30000; request is aborted after this |
| `REVIEW_DAILY_LIMIT` | no | per-user daily review cap, default 20 (cost guard) |
| `MAX_CODE_LENGTH` | no | max characters per review, default 20000 |
| `CLIENT_ORIGIN` | prod | comma-separated allowed origins for CORS |
| `STATIC_DIR` | no | serve a built client from Express (single-server deploy) |

### client/.env (copy from client/.env.example)

| Variable | Required | Notes |
|---|---|---|
| `VITE_API_URL` | prod | e.g. `https://your-api.onrender.com/api`; empty in dev (Vite proxies) |
| `VITE_APP_BASE` | rare | only when served under a sub-path |

## Running the tests (35)

```bash
cd server
npm test
```

Covers: auth (register/login/me, duplicate email 409, bad credentials 401, garbage token 401), projects (CRUD, cross-user 404, malformed id 400, cascade delete), reviews (create + persist, validation 400, cross-user 404, pagination + project filter, history isolation), daily quota (429 after cap), the real Gemini service (JSON parsing, markdown fence stripping, retry-once, empty-response handling, 502, output clamping) and the health endpoint.

The suite uses an in-memory MongoDB per test file; no database setup needed. The Gemini service is exercised both mocked (API level) and unit-tested with `@google/genai` mocked (service level).

## REST API

Base URL: `/api`. Protected routes need `Authorization: Bearer <token>`. Errors use `{ "success": false, "message": "...", "errors": [...] }`.

| Method | Endpoint | Auth | Body / query | Success |
|---|---|---|---|---|
| POST | `/auth/register` | - | name, email, password | 201 `{ token, user }` |
| POST | `/auth/login` | - | email, password | 200 `{ token, user }` |
| GET | `/auth/me` | yes | - | 200 `{ user }` |
| GET | `/projects` | yes | - | 200 `{ projects }` |
| POST | `/projects` | yes | name, description?, defaultLanguage? | 201 `{ project }` |
| GET | `/projects/:id` | yes | - | 200 `{ project, recentReviews }` |
| PUT | `/projects/:id` | yes | name?, description?, defaultLanguage? | 200 `{ project }` |
| DELETE | `/projects/:id` | yes | - | 204 (cascades reviews) |
| POST | `/reviews` | yes | projectId, language, code | 201 `{ review }` |
| GET | `/reviews` | yes | projectId?, page?, limit? | 200 `{ reviews, total, page, pages }` |
| GET | `/reviews/:id` | yes | - | 200 `{ review }` |
| DELETE | `/reviews/:id` | yes | - | 204 |
| GET | `/dashboard/stats` | yes | - | 200 `{ totalProjects, totalReviews, averageScore, recentReviews }` |
| GET | `/health` | - | - | 200 `{ ok, mode }` |

A ready-made Postman collection is included: `postman_collection.json` (set `baseUrl` and `token` collection variables after logging in).

## Deployment (free tiers, per the HLD)

Full step-by-step walkthrough - generating the Gemini key, getting the Atlas URI, Render and Vercel settings, env vars, troubleshooting - lives in **[DEPLOY.md](DEPLOY.md)**. Summary:

1. **MongoDB Atlas** - create a free M0 cluster, add a database user, allow your backend's IP (or 0.0.0.0/0 for Render's dynamic IPs), copy the connection string into `MONGO_URI`.
2. **Backend on Render** - new Web Service from your repo, root directory `server`, build `npm install`, start `npm start`, add the environment variables above (`NODE_ENV=production`). Render free instances sleep after 15 minutes of inactivity; the first request after a sleep takes ~30s.
3. **Frontend on Vercel** - import the repo, root directory `client`, framework Vite, set `VITE_API_URL=https://<your-render-app>/api`, deploy, then add the Vercel domain to `CLIENT_ORIGIN` on Render.

Single-server alternative: build the client (`npm run build` in `client/`), set `STATIC_DIR=../client/dist` on the server and deploy only the server - Express serves the SPA and the API from one origin (CSP headers are configured for the Monaco CDN automatically).

## Design notes (for the report / viva)

- **Authorization**: every query filters by the `userId` from the verified JWT; ownership violations return 404 (not 403) so resource existence is never leaked.
- **Prompt injection baseline**: user code is delimited in `<code>` tags and declared as data; output is forced JSON (`responseMimeType`), validated and clamped (score 0-100, list length <= 10, strings capped); code is never executed.
- **Cost control**: per-user daily cap (`REVIEW_DAILY_LIMIT`), per-user burst limiter keyed by `userId` (not IP), concurrency limit of 3 concurrent Gemini calls, 30s abort timeout with one retry, then a clean 502.
- **LLM output hardening**: `validateReview` coerces, trims and caps every field before it reaches MongoDB.
- **Scores are directional**: LLM scoring is not deterministic; the model used is stored per review (`model` field) for auditability.
- **Free-tier privacy**: Google may review unpaid-tier traffic; the UI warns users not to paste proprietary code.

## Known limitations

- No password reset or email verification.
- Reviews are synchronous request/response (3-15s); no streaming or job queue.
- Very large files are rejected by the 20,000 character limit.
- Demo mode reviews are static samples, not AI analysis.
- In-memory dev database resets on restart (use Atlas or local MongoDB for persistence).
