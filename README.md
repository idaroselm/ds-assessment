# Data Science Technical Assessment Platform

An online, asynchronous technical assessment for data science candidates. Each candidate gets a private link, picks the role they're preparing for, and writes real Python and SQL in the browser with nothing to install. Evaluators score the submissions against rubrics and send each candidate an emailable feedback report.

I built this for the Vanderbilt MSDS student council's mock technical interview. It ran end to end for the cohort that signed up: links went out, students took the test on their own time, the council scored every submission, and each student received a personal results report.

**Stack:** Next.js 15 (App Router, server actions) · React 19 · TypeScript · Supabase (Postgres) · Vercel · Pyodide (WebAssembly Python) · sql.js

![Evaluator dashboard](docs/screenshots/dashboard.png)

> The screenshots show fictional sample candidates generated for this README. No real candidate data is in this repository.

---

## Why I built it

Technical interviews for data roles are hard to practice for. Most practice sites test trivia or LeetCode-style puzzles, while real assessments ask you to clean a messy dataset, write a SQL report, and explain what the numbers mean for the business. The council wanted to give students that experience, with feedback from people who had been through it, without needing a proctor in the room or asking students to install anything.

That set the requirements: it had to run entirely in the browser, be fair across different roles, be hard to game, and keep scoring and feedback manageable for a small volunteer team.

## What it does

### For candidates

| | |
|---|---|
| ![Welcome page with role selection](docs/screenshots/welcome.png) | **Choose a role, then start the clock.** Every candidate takes the same 40-point core section (statistics, probability, SQL, Python), then a 60-point section for their role: **Data Analyst / Analytics & BI**, **Data Scientist / ML** or **Data Engineer**. The rules, including that AI tools aren't permitted, are shown before the test starts. |
| ![Test runner with an SQL question and its output](docs/screenshots/runner.png) | **Real code, in the browser.** Python runs on [Pyodide](https://pyodide.org) (pandas, NumPy and scikit-learn included) and SQL on [sql.js](https://sql.js.org). Answers autosave, the timer survives reloads, and the test submits itself when time runs out. |

### For evaluators

| | |
|---|---|
| ![Review page with rubric and evaluator notes](docs/screenshots/review.png) | **Review against a rubric.** Multiple choice is auto-scored. For code and written answers, evaluators see the candidate's code and output, re-run it (with hidden tests appended), and score against the rubric. The evaluator notes show what's planted in *this candidate's* dataset and what their numbers should be. |
| ![Results report for a candidate](docs/screenshots/report.png) | **Send feedback in one step.** Each candidate gets a results report with section scores, feedback on every question, the correct answers with explanations, and a summary of test activity. One click copies it as formatted HTML for Gmail or Outlook, or saves it as a PDF. |

## Engineering highlights

**Running untrusted code safely.** Candidate Python runs in a Web Worker inside a sandboxed iframe (`sandbox="allow-scripts"`, an opaque origin, and a Content Security Policy that only allows the Pyodide CDN). An earlier version ran the worker on the app's own origin, where a candidate's code could have called the admin export with an evaluator's session cookie. I wrote an exploit that read 5,310 bytes of `/admin/export`, then moved execution into the sandbox and confirmed the same exploit fails. The server never executes candidate code.

**Answer keys never reach the browser.** Questions are defined once with their answer key, rubric, hidden tests and evaluator notes. `toPublic()` strips all of that server-side, and a candidate's browser only receives the questions drawn for them.

**A randomized question bank.** Most positions in the test are slots with 2–6 interchangeable versions on the same topic, with the same format and points. When a candidate starts, the app draws one version per slot and saves the draw, so a reload never reshuffles. The bank holds 76 questions, which gives between 87,000 and 1.4 million distinct tests per role. Every draw still totals 100 points, so scores stay comparable.

**A dataset for every candidate.** The case studies use a churn dataset generated from a per-candidate seed. Everyone gets the same columns, the same kinds of planted data-quality problems and the same overall churn rate, but every number differs, and so does the hidden pattern: which feature drives churn most and which plan is high-risk. Driver effects are standardized so the stated ranking actually holds in the generated data. Copied conclusions don't transfer, and the review page shows each candidate's true figures.

**Multiple choice that can't be gamed.** I audited the options for test-taking tells (longest answer, hedged wording, absolutes) and rebalanced them until the best "test-wise" strategy I could find scored 30%, against 25% for random guessing. Option order is shuffled per candidate.

**Integrity signals, not accusations.** The app records time on each question, paste events (with size), copies and tab switches. Evaluators see them per question, with large pastes highlighted, and candidates see the same numbers in their report with a neutral explanation. They prompt a conversation; they aren't treated as proof.

**Small-team security.** Evaluators sign in with a shared password that issues an HMAC-signed, HTTP-only session cookie. Failed sign-ins are rate-limited per IP and globally. Supabase row-level security is on with no policies, so only the server's service-role key can touch the data. Candidate links use 192-bit random tokens.

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Candidate's browser"]
    UI["Test runner (React)"]
    subgraph Sandbox["Sandboxed iframe (opaque origin, CSP)"]
      W["Web Worker + Pyodide"]
    end
    SQL["sql.js (WebAssembly SQLite)"]
  end
  subgraph Vercel["Next.js on Vercel"]
    SA["Server actions: start, autosave, submit"]
    ADM["Evaluator pages: review, score, report, export"]
    DS["Per-candidate dataset generator"]
  end
  DB[("Supabase Postgres: candidates, login_attempts")]

  UI -- "public questions only" --> SA
  UI <--> SQL
  UI <-- "postMessage" --> W
  SA --> DB
  ADM --> DB
  DS -- "subscriptions.csv (seeded)" --> UI
```

Everything a candidate does is a server action: drawing their questions, autosaving (debounced, plus on tab hide), and submitting. The server rejects saves after the deadline plus a 60-second grace period, then finalizes the last saved answers. Each candidate is one row in a `candidates` table, with answers, scores and metadata stored as JSONB, so adding a role or a question version needs no migration.

## Project layout

```
src/
  app/
    t/[token]/          candidate welcome page, test runner, server actions, dataset download
    admin/              dashboard, review & scoring, results report, question bank, CSV export
  components/           TestRunner, CodeCell, ReviewPanel, ReportToolbar, ...
  lib/
    assessment.ts       roles, core and track questions, drawing and public views
    variants*.ts        interchangeable question versions
    dataset.ts          seeded per-candidate case dataset
    attempt.ts          deadlines, autosave sanitizing, finalizing
    auth.ts, lockout.ts evaluator sessions and sign-in rate limiting
    store.ts            Supabase store (and a local file store for development)
public/py-sandbox.html  sandboxed Python worker host
supabase/               schema and migrations
```

## Run it locally

```bash
npm install
cp .env.example .env.local   # set ADMIN_PASSWORD and SESSION_SECRET
npm run dev
```

Open http://localhost:3000/admin and sign in with `ADMIN_PASSWORD`. Without Supabase credentials, data is stored in `.data/db.json` (for local development only).

<details>
<summary><strong>Deploy to Supabase + Vercel (free tiers)</strong></summary>

1. Create a Supabase project. In **SQL Editor**, run [`supabase/schema.sql`](supabase/schema.sql), then [`supabase/002_login_attempts.sql`](supabase/002_login_attempts.sql) to turn on the sign-in lockout.
2. From **Project Settings → API**, copy the Project URL and the `service_role` key. The key stays on the server only.
3. Import the repo in Vercel and set these environment variables:

   | Variable | Value |
   |---|---|
   | `SUPABASE_URL` | Project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | `service_role` key |
   | `ADMIN_PASSWORD` | A long random password for the evaluation team (16+ characters) |
   | `SESSION_SECRET` | A long random string (`openssl rand -hex 32`) |
   | `PUBLIC_BASE_URL` | *(optional)* the public URL used in candidate links |

4. Deploy, open `/admin`, create a test candidate, and take the test once yourself before sending real links.

Supabase free projects pause after about a week of inactivity, so un-pause before an assessment round.

</details>

<details>
<summary><strong>Customizing questions and roles</strong></summary>

- All content lives in [`src/lib/assessment.ts`](src/lib/assessment.ts): the core questions and one `Track` per role, each question with its prompt, answer key, points, rubric and evaluator notes. Question versions live in [`variants.ts`](src/lib/variants.ts) and [`variants-applied.ts`](src/lib/variants-applied.ts).
- Keep core plus each track at 100 points, and keep question ids unique and stable once candidates have started.
- To add a role, add a `Track` to `tracks`. It appears on the role picker, the dashboard and the CSV export automatically.
- The evaluator-only **Question bank** page lists every question the test can draw, alongside the council's interview question bank ([`src/data/council-bank.json`](src/data/council-bank.json)), with links between related topics. Refresh that copy with `npm run import:bank -- "<path to .xlsx>"`.

</details>

## Limitations and what I'd do next

- **It's unproctored.** The rules, per-candidate datasets, randomized questions and activity signals raise the bar, but a determined candidate can use a second device. The strongest safeguards remain the format, where most points come from evaluator-graded reasoning, and a short follow-up conversation about the candidate's own work.
- **One shared evaluator password.** Per-person accounts with Supabase Auth would give a real audit trail of who scored what.
- **Scoring is manual for open-ended answers.** Next, I'd add per-criterion rubric scoring and automated checks for SQL (comparing against the reference output) and Python (running hidden tests automatically) to speed up the first pass.
- **Links are sent by hand.** Sending invitations and results by email from the app would remove the last copy-paste steps.

## Credits

Designed and built by Ida Metiam for the Vanderbilt MSDS student council's mock technical interview. The council's interview question bank informed the topics covered.

## License

[MIT](LICENSE) © 2026 Ida Metiam
