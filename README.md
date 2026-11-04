# Data Science Technical Assessment

An online, asynchronous technical assessment for data science candidates.

- **Candidates** each get a private link (`/t/<token>`). They can run Python (pandas, NumPy, scikit-learn) and SQL directly in the browser with nothing to install. Answers save automatically, and a timer submits the test when time runs out.
- **Evaluators** sign in at `/admin`. From there they can create candidate links, track who has started or submitted, review each submission against its rubric (and re-run the candidate's code), enter scores and feedback, and export everything to CSV.

The default assessment is 8 questions, 100 points, and 120 minutes:

| # | Type | Points | Topic |
|---|---|---|---|
| 1–5 | Multiple choice (auto-graded) | 20 | p-values, leakage, imbalanced metrics, bias–variance, SQL join semantics |
| 6 | Python | 20 | Precision/recall/F1 from scratch, with visible tests and hidden evaluator tests |
| 7 | SQL (SQLite) | 20 | Regional revenue report: LEFT JOIN, filtering in ON, COUNT DISTINCT, COALESCE |
| 8 | Applied dataset case | 40 | Churn analysis on `subscriptions.csv` with planted data-quality issues; code plus a write-up |

## Run it locally

```bash
cd ds-assessment
npm install
cp .env.example .env.local   # then set ADMIN_PASSWORD and SESSION_SECRET
npm run dev
```

Open http://localhost:3000/admin and sign in with `ADMIN_PASSWORD`. Without Supabase credentials, data is stored in `.data/db.json`. That file store is meant for local testing only.

## Deploy (Supabase + Vercel, both free tiers)

1. **Create the database.** Create a project at [supabase.com](https://supabase.com). Open **SQL Editor**, paste the contents of [`supabase/schema.sql`](supabase/schema.sql), and run it.
2. **Get the keys.** Go to **Project Settings → API** and copy the **Project URL** and the **service_role** key. The service_role key is a secret: it lives only on the server and never goes in browser code.
3. **Push this folder to GitHub.** It can be its own repo, or part of a bigger one.
4. **Import the repo in [Vercel](https://vercel.com/new).** If the app sits in a subfolder, set **Root Directory** to `ds-assessment`. Then add these environment variables:

   | Variable | Value |
   |---|---|
   | `SUPABASE_URL` | Project URL from step 2 |
   | `SUPABASE_SERVICE_ROLE_KEY` | service_role key from step 2 |
   | `ADMIN_PASSWORD` | A strong password shared with the evaluation team |
   | `SESSION_SECRET` | A long random string (`openssl rand -hex 32`) |
   | `PUBLIC_BASE_URL` | *(optional)* e.g. `https://assessment.yourdomain.edu`, used when building candidate links |

5. **Deploy.** Then go to `https://<your-app>.vercel.app/admin`, create a test candidate, and take the test once yourself before sending real links.

## Day-to-day use

1. In `/admin`, create a link for each candidate: name, email, time limit, and a "must start by" date. Send them the link yourself, by email or another channel.
2. Time limit and expiry both apply. The candidate has *N* minutes from when they click **Start**. The attempt also ends when the link expires, if that comes first. To give someone extra time as an accommodation, raise their time limit when you create their link.
3. When a candidate submits, or time runs out, the multiple-choice questions are scored automatically. Evaluators score the Python, SQL and case questions against the rubric. Each question has collapsible **Evaluator notes**: the reference solution, the expected SQL output, hidden Python tests, and the data issues planted in the case dataset.
4. Use **Export CSV** to pull all scores and feedback into a spreadsheet.

## Editing the questions

All content lives in [`src/lib/assessment.ts`](src/lib/assessment.ts): prompts, options, answer keys, points, rubrics, and evaluator notes. Answer keys, rubrics and notes are removed by `toPublic()` before anything is sent to a candidate's browser.

- **Keep question `id`s stable** once candidates have started, because answers and scores are stored by id.
- Prompts support light markdown: `**bold**`, `` `code` ``, `-` and `1.` lists, and simple `|` tables.
- To regenerate the case dataset, edit [`scripts/gen-dataset.mjs`](scripts/gen-dataset.mjs) and run `npm run gen:dataset`.

## How it works

- **Stack:** Next.js 15 (App Router, server actions) and a single Postgres table in Supabase (`candidates`, with JSONB answers and scores). Row-level security is on with no policies, so only the server's service-role key can read or write the table.
- **Candidate links** use 192-bit random tokens. Pages are marked `noindex`.
- **Autosave** runs about 1 second after each change, when the tab is hidden, and every 15 seconds if a save failed. The server rejects saves after the deadline plus a 60-second grace period, and finalizes the last saved answers.
- **Code execution** happens entirely in the candidate's browser. Python uses [Pyodide](https://pyodide.org) in a Web Worker, which is killed after 2 minutes so an infinite loop can't hang the page. SQL uses [sql.js](https://sql.js.org) with a fresh database on each run. The server never executes candidate code.
- **Evaluator auth** is one shared team password, which issues a signed, HTTP-only session cookie that lasts 12 hours.

## Known limitations

- **Integrity:** this is an unproctored, take-home-style test. "Tab switches" counts how many times the candidate left the page. It's a signal worth asking about, not proof of anything. Questions that require explaining reasoning (like the write-up) are the best defense against AI-assisted answers. Consider a short follow-up conversation about a candidate's own submission.
- **One shared evaluator password,** with no per-person accounts. Evaluators type their name in "Scored by." If you need individual logins, Supabase Auth can be added.
- Python and SQL are loaded from public CDNs (jsdelivr and cdnjs), so candidates need internet access. That's normal for an online test.
- **Supabase free projects pause after about a week of inactivity.** Un-pause the project before a hiring round, or use a paid plan while links are active.
- No emails are sent automatically. You send candidates their links yourself.
