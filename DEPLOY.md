# Deployment guide - free tiers, end to end

Total time: ~45 minutes. Order matters: do the steps top to bottom.

```
  Browser ──► Vercel (React SPA)  ──►  Render (Express API)  ──►  Atlas (MongoDB M0)
              *.vercel.app             *.onrender.com            mongodb+srv://…
                                            │
                                            └──►  Google AI Studio (Gemini, free tier)
```

What you will create, in order:

1. MongoDB Atlas account + free M0 cluster  → `MONGO_URI`
2. Google AI Studio key                     → `GEMINI_API_KEY`
3. GitHub repo with this code
4. Render web service (backend)             → `https://<api>.onrender.com`
5. Vercel project (frontend)                → `https://<app>.vercel.app`
6. Wire `CLIENT_ORIGIN` back on Render      → done

> Tip: the app runs without the Gemini key. With `GEMINI_API_KEY` unset the
> server returns clearly-labelled **demo mode** reviews, so you can deploy the
> whole pipeline first and add the key afterwards without changing anything else.

---

## Step 1 - MongoDB URI (Atlas M0, ~10 min)

1. Sign up at <https://www.mongodb.com/cloud/atlas/register> (Google account or email - no card required).
2. If asked what you're building, choose "Learning / exploring" and skip the questionnaires.
3. **Create deployment → M0 FREE** (512 MB). Provider: AWS, Region: **Oregon** (the Render free tier runs in Oregon - co-locating keeps review latency low).
4. **Security Quickstart** screen:
   - Database user: e.g. `aicr_admin`. Password: use **Auto-generate** and copy it somewhere now.
     (Avoid `@ : /` in the password, or URL-encode them: `@` → `%40`.)
   - Network access: **Add entries → Allow access from anywhere (`0.0.0.0/0`)**.
     This is required for Render's free tier - its outbound IPs are dynamic.
5. When the cluster is ready: **Database → Connect → Drivers → Node.js** and copy the connection string. It looks like:

   ```
   mongodb+srv://aicr_admin:<db_password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```

6. Edit it in two places before using it:
   - replace `<db_password>` with the password you saved;
   - insert a database name before the `?` so the collections land somewhere named:

   ```
   mongodb+srv://aicr_admin:S3cretP4ss@cluster0.xxxxx.mongodb.net/aicr?retryWrites=true&w=majority
   ```

   That final string is your **`MONGO_URI`**.

| Symptom | Meaning |
|---|---|
| `MongooseServerSelectionError` / timeout | IP not whitelisted (missing `0.0.0.0/0`) |
| `bad auth : authentication failed` | wrong user/password (or unencoded special chars) |

---

## Step 2 - Gemini API key (~5 min)

1. Open <https://aistudio.google.com> and sign in with any Google account. **No credit card is needed** - the free tier is enabled by default.
2. Click **Get API key → Create API key**. For new users AI Studio auto-creates a Google Cloud project for the key to live in.
3. Copy the key (starts with `AIza...`). That is your **`GEMINI_API_KEY`**.
4. Pick the model: open <https://aistudio.google.com/docs/models> (and the **rate limits** page linked there) and copy the **exact free-tier Flash model ID** into `GEMINI_MODEL`. Model IDs rotate - an outdated ID returns 404/429 from the API. (As of late 2026 the free tier lists the Gemini 3.x Flash / Flash-Lite family; the built-in default `gemini-2.5-flash` may carry a much smaller daily quota than the current generation.)
5. Free-tier facts that matter for this app:
   - quotas are **per project** and reset at **midnight US Pacific** (~13:30 IST);
   - hitting the daily cap is a **hard block** - requests fail until reset (the app also enforces its own, much lower per-user cap of 20 reviews/day via `REVIEW_DAILY_LIMIT`);
   - Google may review unpaid-tier prompts - **don't paste proprietary code** (the UI warns users about this too).

---

## Step 3 - Push the code to GitHub (~5 min)

```bash
cd ai-code-review-assistant
git init
git add .
git commit -m "AI Code Review Assistant - initial release"
git branch -M main
git remote add origin https://github.com/<you>/ai-code-review-assistant.git
git push -u origin main
```

A private repo is fine - both Render and Vercel can deploy from one.
`.gitignore` already excludes `.env`, `node_modules` and `dist`, so your secrets stay local. Fill in the real values in `server/.env` and `client/.env` for local testing, but never commit them.

---

## Step 4 - Backend on Render (~15 min)

1. <https://render.com> → **sign in with GitHub** → **New → Web Service** → pick the repo.
2. Settings:

| Field | Value |
|---|---|
| Root Directory | `server` |
| Runtime | Node |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Instance Type | Free |
| Health Check Path | `/api/health` |

3. **Environment → Add** all of these (secrets stay encrypted at rest on Render):

| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGO_URI` | the Atlas string from step 1 |
| `JWT_SECRET` | generate once: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `GEMINI_API_KEY` | the `AIza...` key from step 2 |
| `GEMINI_MODEL` | the exact model ID from step 2 |
| `CLIENT_ORIGIN` | *(leave empty for now - filled in step 6)* |

Optional overrides (defaults are already correct): `JWT_EXPIRES_IN=7d`, `REVIEW_DAILY_LIMIT=20`, `GEMINI_TIMEOUT_MS=30000`, `MAX_CODE_LENGTH=20000`.

4. **Create Web Service** and wait for the build (~2 min).
5. Verify: open `https://<your-service>.onrender.com/api/health` →

   ```json
   {"ok": true, "mode": "ai"}       ← key set
   {"ok": true, "mode": "demo"}     ← key not set yet
   ```

Free-tier note: the instance **sleeps after ~15 minutes of inactivity**; the first request afterwards takes ~30-60 s while it cold-boots. Keep-alive option at the end of this guide.

---

## Step 5 - Frontend on Vercel (~10 min)

1. <https://vercel.com> → **sign in with GitHub** → **Add New → Project** → import the same repo.
2. **Root Directory: `client`** - Vercel auto-detects Vite (build `npm run build`, output `dist`).
3. **Environment Variables**:

| Key | Value |
|---|---|
| `VITE_API_URL` | `https://<your-service>.onrender.com/api`  ← **must include the `/api` suffix** |

4. **Deploy** and copy the URL, e.g. `https://ai-code-review-you.vercel.app`.

`client/vercel.json` ships a rewrite rule so client-side routes survive a hard refresh (`/login`, `/reviews/:id`, ...) instead of 404ing.

---

## Step 6 - Close the loop (2 min)

1. Back on **Render → your service → Environment**: set

   ```
   CLIENT_ORIGIN=https://<your-app>.vercel.app
   ```

   (no trailing slash, exact scheme+host). If you also want Vercel's preview deployments to work, add them comma-separated. Save - Render redeploys automatically.
2. End-to-end smoke test on the Vercel URL:
   - Register → create a project → paste code → **Review Code** (3-15 s) → check the score ring, suggestions and the diff view;
   - History shows the review; Dashboard counters update;
   - Hard-refresh on `/login` - should render the page, not 404;
   - `GET /api/health` shows `"mode": "ai"`.

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Browser console CORS error | `CLIENT_ORIGIN` missing or mismatched | exact origin, no trailing slash, redeploy on Render |
| Review returns 502 "review service unavailable" | wrong `GEMINI_MODEL`, or free-tier quota exhausted | verify the ID on the AI Studio rate-limits page; check Render Logs; retry after midnight PT (~13:30 IST) |
| Render logs: `MongooseServerSelectionError` | Atlas network access or credentials | add `0.0.0.0/0`, check user/password |
| Toast: "Cannot reach the server" | `VITE_API_URL` missing or without `/api` | fix on Vercel, **redeploy** (env changes need a rebuild) |
| Suddenly logged out / 401 loops | `JWT_SECRET` changed after a redeploy | log out and register/login again (old tokens stay invalid - by design) |
| First page load hangs ~30-60 s | Render free-tier cold start | normal; keep-alive below |
| 429 "Daily limit reached" | hit `REVIEW_DAILY_LIMIT` (20/day/user) | wait for the PT-midnight reset or raise the env var |

## Optional: keep the API warm

Render free sleeps idle services. Create a job at <https://cron-job.org> that `GET`s `https://<your-service>.onrender.com/api/health` every 10 minutes. One free-tier service runs ~730 h/month, which fits Render's 750 free instance-hours - but the pinger is the first thing to drop if the free quota gets tight.

## Alternative: single-server deploy

Skip Vercel entirely: `cd client && npm run build`, commit the repo, and on Render set `STATIC_DIR=../client/dist`. Express then serves the SPA and the API from one origin (SPA fallback and Monaco CDN CSP are already wired in `app.js`); `VITE_API_URL` and `CLIENT_ORIGIN` become unnecessary. Trade-off: every client change requires a backend redeploy.
