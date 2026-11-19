# Data Science Technical Assessment

An online, asynchronous technical assessment for data science candidates.

- **Candidates** each get a private link (`/t/<token>`). On the welcome screen they **pick the role they're applying for**, and the role locks once they start. They can run Python (pandas, NumPy, scikit-learn) and SQL directly in the browser with nothing to install. Answers save automatically, and a timer submits the test when time runs out.
- **Evaluators** sign in at `/admin`. From there they can create candidate links, see each candidate's role and status, review submissions against their rubric (and re-run the candidate's code), enter scores and feedback, and export everything to CSV.

## Assessment structure

Every candidate takes the same **core section (40 points)**, then a **role section (60 points)**, so every candidate is scored out of 100 and core scores are directly comparable across roles. The default time limit is 150 minutes; you can set a different limit per candidate when creating their link.

Each position lists its versions; a candidate gets one per position (see **Randomized question bank** below).

**Core: all roles (40)**

| Position | Versions | Type | Points |
|---|---|---|---|
| Statistical inference | p-value · confidence interval · a non-significant result | Multiple choice (auto-graded) | 5 |
| Bias in data | Simpson's paradox · confounding · survivorship bias | Multiple choice | 5 |
| SQL concepts | LEFT JOIN + WHERE · NULLs in aggregates · WHERE vs HAVING | Multiple choice | 5 |
| Probability | Bayes and base rates · at least one failure · two aces · normal distribution | Multiple choice | 5 |
| Python & tools | tuple vs list as a dict key · building a DataFrame · undoing a bad commit with git | Multiple choice | 5 |
| SQL report | regional revenue · enrollment by major · club dues (LEFT JOIN, filters in ON, COUNT DISTINCT, COALESCE) | SQL | 15 |

**Data Analyst / Analytics & BI (60)**
- Experiments (MC 5): A/B test peeking · many metrics · sample ratio mismatch
- Describing data (MC 5): skewed metrics · percent vs percentage points · small denominators · descriptive vs predictive vs prescriptive
- Charts (MC 5): choosing a chart · comparing many categories · truncated axes · two numeric variables
- SQL (15): monthly revenue with growth (`LAG()`) · time to second purchase
- Business case (written 10): measuring a new feature · an estimation problem · turning data into revenue
- Churn KPI briefing for leadership (dataset case 20)

**Data Scientist / ML (60)**
- Leakage and validation (MC 5): leakage · forecasting validation · a future feature · KNN imputation
- Evaluation metrics (MC 5): imbalanced classes · choosing recall · ROC vs PR · RMSE vs MAE
- Model behavior (MC 5): bias–variance · ridge regularization · overfitting · ensembles
- Probability (MC 5): conditional dice · two children · at least one ace
- ML methods (MC 5): supervised vs unsupervised · k-means scaling · choosing k · PCA · reading a logistic regression · deep learning vs classical ML
- Precision/recall/F1 from scratch, with visible and hidden tests (Python 10)
- Product sense: does a churn model actually help the business? (written 10)
- Churn modeling case (dataset case 15)

**Data Engineer (60)**
- Reliability (MC 5): idempotent retries · at-least-once delivery · backfills
- Modeling (MC 5): star schema facts · choosing the grain · why denormalize
- Data at scale (MC 5): slowly changing dimensions · late-arriving data · partitioning · Spark/Hadoop shuffles · when you actually need big data tools
- SQL (20): deduplicating an event stream · current state from a change log (`ROW_NUMBER()`)
- A validated, idempotent load step with rejects and a design write-up (dataset case 25)

### Randomized question bank

Every multiple-choice and SQL question, and the Analyst's written business case, is a **slot** with 2–6 interchangeable versions: same topic, same format, same points. When a candidate presses Start, the app draws one version per slot and saves the draw with the candidate, so reloading never reshuffles, and evaluators always see exactly what that candidate got. The Python, dataset-case and Data Scientist written questions are the same for everyone in a role.

The bank has 74 questions, which gives roughly 87,000 to 1.1 million distinct tests per role. Every draw still totals 100, and candidates in the same role always cover the same topics. Only the versions drawn are sent to a candidate's browser, never the rest of the bank.

The versions live in [`src/lib/variants.ts`](src/lib/variants.ts) and [`src/lib/variants-applied.ts`](src/lib/variants-applied.ts), keyed by the original question's id in [`src/lib/assessment.ts`](src/lib/assessment.ts). `variants-applied.ts` holds applied versions of topics from the student council's interview question bank. To add a version, append a question with the same `type` and `points` and a new unique `id`. For SQL, include an expected output and reference solution in `reference`, and run the reference solution against the `setupSql` before using it. Don't delete or rename a version that candidates may already have drawn.

**Question types:** multiple choice (auto-graded), Python, SQL, dataset case (code plus a write-up), and written response (open-ended, scored against a rubric). Everything except multiple choice is scored by evaluators.

All three cases use the same [`subscriptions.csv`](public/datasets/subscriptions.csv), which contains deliberate data-quality problems. Each question's **Evaluator notes** list exactly what's planted, along with reference solutions, expected outputs, and what a strong written answer covers.

## Run it locally

```bash
cd ds-assessment
npm install
cp .env.example .env.local   # then set ADMIN_PASSWORD and SESSION_SECRET
npm run dev
```

Open http://localhost:3000/admin and sign in with `ADMIN_PASSWORD`. Without Supabase credentials, data is stored in `.data/db.json`. That file store is meant for local testing only.

## Deploy (Supabase + Vercel, both free tiers)

1. **Create the database.** Create a project at [supabase.com](https://supabase.com). Open **SQL Editor**, paste the contents of [`supabase/schema.sql`](supabase/schema.sql), and run it. Then do the same with [`supabase/002_login_attempts.sql`](supabase/002_login_attempts.sql), which turns on the sign-in lockout (until it's run, the dashboard shows a warning and sign-in works without a lockout).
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
4. Use **Export CSV** to pull all scores and feedback into a spreadsheet. Columns are by position (`q1_…`, `q2_…`), each with the id of the version that candidate drew. Read positions together with the `role` column.

## Editing the questions and roles

All content lives in [`src/lib/assessment.ts`](src/lib/assessment.ts): the `CORE` questions, one `Track` per role (`ANALYST`, `SCIENTIST`, `ENGINEER`), and for each question its prompt, options, answer key, points, rubric and evaluator notes. Answer keys, rubrics and notes are removed by `toPublic()` before anything is sent to a candidate's browser.

- **To add a role,** create another `Track` object (`id`, `name`, `summary`, `questions`) and add it to `tracks`. It appears on the role picker, the dashboard and the CSV automatically.
- **Keep core plus each track at 100 points,** so totals are comparable across roles. Keep each rubric's points equal to its question's points.
- **Question `id`s must be unique** across core and all tracks. Keep them stable once candidates have started, because answers and scores are stored by id.
- Prompts support light markdown: `**bold**`, `*italic*`, `` `code` ``, `-` and `1.` lists (with one level of indented sub-items), and simple `|` tables.
- To regenerate the case dataset, edit [`scripts/gen-dataset.mjs`](scripts/gen-dataset.mjs) and run `npm run gen:dataset`. Don't use `NA` as a category code: pandas reads it as missing by default.
- The candidate's role and drawn questions are stored in the `meta` JSON column (`meta.role`, `meta.questionIds`), so adding roles or versions needs no database change. Candidates who started before roles existed are graded on the Data Scientist / ML track.

## Council interview question bank

The evaluator dashboard has a **Question bank** page (`/admin/bank`, evaluators only) with two tabs:

- **Council interview bank:** the 44 questions and expected answers from the student council's spreadsheet ("MSDS SC - Async Tech Interview Question Bank"). Filter by role, by whether the test covers a question, or by search. Each question links to the test questions that cover its topic. Three experience questions ("tools you've used", "favorite language", "libraries") are marked for live interviews instead.
- **Assessment questions:** all 74 questions the test can draw, with role, position, version, points, answer key or rubric, and evaluator notes. Each links back to the related council questions.

The spreadsheet is copied into the app as [`src/data/council-bank.json`](src/data/council-bank.json). Nothing reads the Google Sheet live. To refresh the copy after the sheet changes, download it as .xlsx and run:

```bash
npm run import:bank -- "path/to/MSDS SC - Async Tech Interview Question Bank.xlsx"
```

Each council question's id comes from its text, so the topic links in [`src/lib/council-links.ts`](src/lib/council-links.ts) survive a re-import. If a question is reworded, update its id there. The page and its data are rendered on the server for signed-in evaluators only, and never reach candidates' browsers.



- **Stack:** Next.js 15 (App Router, server actions) and a single Postgres table in Supabase (`candidates`, with JSONB answers and scores). Row-level security is on with no policies, so only the server's service-role key can read or write the table.
- **Candidate links** use 192-bit random tokens. Pages are marked `noindex`.
- **Autosave** runs about 1 second after each change, when the tab is hidden, and every 15 seconds if a save failed. The server rejects saves after the deadline plus a 60-second grace period, and finalizes the last saved answers.
- **Code execution** happens entirely in the candidate's browser. Python uses [Pyodide](https://pyodide.org) in a Web Worker, which is killed after 2 minutes so an infinite loop can't hang the page. SQL uses [sql.js](https://sql.js.org) with a fresh database on each run. The server never executes candidate code.
- **Evaluator auth** is one shared team password, which issues a signed, HTTP-only session cookie that lasts 12 hours.

## Known limitations

- **Integrity:** this is an unproctored, take-home-style test. What's in place:
  - **Clear rules up front:** the welcome page shows an "Assessment rules" box stating that AI tools (ChatGPT, Claude, Gemini, Copilot and similar) are not permitted, that candidates must work alone, and that breaking these rules disqualifies a submission. Edit the wording in `rules` in [`src/lib/assessment.ts`](src/lib/assessment.ts).
  - **No answer leaks:** candidates' browsers only receive their own drawn questions, without answer keys, rubrics, hidden tests, evaluator notes or dataset facts. Scores are never shown to candidates.
  - **No guessing shortcuts in multiple choice:** options are balanced for length and wording (no "the longest/hedged answer is right" pattern; the best test-wise strategy we could find scores about 30% vs 25% for random guessing), and option order is shuffled per candidate.
  - **Less to share:** each candidate draws one of 3+ versions per position, sees options in their own order, and analyzes their **own version of the case dataset** (different numbers, and the strongest churn driver and high-risk plan vary). The review page shows that candidate's true figures, so copied numbers stand out.
  - **Activity signals:** time on each question, paste events (with size), copies and tab switches are recorded and shown per question; large pastes into code or write-ups are highlighted. Candidates are told this on the welcome page. These are reasons to ask a question, not proof: people paste their own notes, and a determined candidate can use a second device.
  - **Sign-in lockout:** 5 wrong evaluator passwords from one address lock it for 15 minutes; 30 from anywhere lock sign-in for everyone for 15 minutes. Use a long random `ADMIN_PASSWORD` (the dashboard warns if it's under 16 characters).
  - The strongest defense against AI-assisted answers is still the format (most points are evaluator-graded reasoning) plus a short follow-up conversation about the candidate's own submission.
- **One shared evaluator password,** with no per-person accounts. Evaluators type their name in "Scored by." If you need individual logins, Supabase Auth can be added.
- Python and SQL are loaded from public CDNs (jsdelivr and cdnjs), so candidates need internet access. That's normal for an online test.
- **Supabase free projects pause after about a week of inactivity.** Un-pause the project before a hiring round, or use a paid plan while links are active.
- No emails are sent automatically. You send candidates their links yourself.
