import type { Assessment, Candidate, Entry, PublicQuestion, Question, Slot, Track } from "./types";
import { VARIANTS } from "./variants";
import { APPLIED_VARIANTS } from "./variants-applied";

/**
 * The assessment content. Edit this file to change questions, points, rubrics and roles.
 *
 * Structure: every candidate answers the CORE questions, then the questions of the
 * role TRACK they pick on the welcome screen. Keep core + each track = 100 points so
 * scores are comparable across roles.
 *
 * Answer keys, rubrics and reference notes stay on the server: see toPublic() below.
 * Question `id`s must be unique across core and all tracks, and should stay stable once
 * candidates have started (answers and scores are keyed by id).
 */

const DATASET = { datasetUrl: "/datasets/subscriptions.csv", datasetFilename: "subscriptions.csv" };

const DATASET_ISSUES = `Each candidate gets their own version of this dataset: same columns and the same kinds of planted
problems, but different numbers, and the strongest churn driver and the high-risk plan vary. The exact figures for
THIS candidate are listed above on the review page; judge their numbers against those.
Planted problem types: exact duplicate rows; blank days_since_last_login and region; tenure_months = -1; inconsistent
plan labels ("Pro", "BASIC", "pro ", "Enterprise"); one monthly_fee = 99999. Enterprise and discounts are protective,
region has no real effect, and base churn is ≈ 27% for everyone.
(Candidates who started before per-candidate datasets used the shared file, where inactivity is the strongest
driver and basic is the high-risk plan.)`;

// ═══════════════════════════════ CORE (40 pts, all roles) ═══════════════════════════════
const CORE: Question[] = [
  {
    id: "mcq-pvalue",
    type: "mcq",
    title: "Interpreting a p-value",
    points: 5,
    prompt:
      "An A/B test of a new checkout page reports p = 0.03 for the difference in conversion rate (α = 0.05). Which statement is correct?",
    options: [
      "There is a 3% probability that the new page is no better than the old page.",
      "If there were truly no difference, data this extreme would occur 3% of the time.",
      "There is a 97% probability that the new page has a higher conversion rate than the old.",
      "The new page raised conversion by 3 points, and that lift is statistically reliable.",
    ],
    correct: [1],
    explanation: "A p-value is P(data at least this extreme | H0), not P(H0 | data).",
  },
  {
    id: "mcq-aggregation",
    type: "mcq",
    title: "Aggregated vs. segmented results",
    points: 5,
    prompt:
      "Hospital A has a higher overall patient survival rate than Hospital B. But within each severity group (mild and severe), Hospital B's survival rate is higher. What is the most likely explanation?",
    options: [
      "This points to a data error, since a hospital worse in each group should be worse overall.",
      "A sees far more mild cases, so case mix inflates its overall rate (Simpson's paradox).",
      "Hospital B's subgroups are small, so its higher subgroup rates are likely to be noise.",
      "Overall rates are the fairer comparison, so Hospital A is genuinely the better hospital.",
    ],
    correct: [1],
    explanation: "Simpson's paradox: a confounder (severity) is unevenly distributed between the groups.",
  },
  {
    id: "mcq-leftjoin",
    type: "mcq",
    title: "SQL join semantics",
    points: 5,
    prompt:
      "Query: SELECT c.id, o.amount FROM customers c LEFT JOIN orders o ON o.customer_id = c.id WHERE o.status = 'paid'. What happens to customers who have no orders?",
    options: [
      "They appear once each, with amount set to NULL, because the LEFT JOIN keeps unmatched rows.",
      "They're dropped: o.status is NULL for them, so the WHERE acts like an inner join.",
      "They appear once each with amount = 0, since SQL fills missing numeric values with zero.",
      "The query raises an error, because WHERE can't reference the right-hand table of a join.",
    ],
    correct: [1],
    explanation: "Move the condition into the ON clause to keep unmatched customers.",
  },
  {
    id: "mcq-bayes",
    type: "mcq",
    title: "Probability: a positive test result",
    points: 5,
    prompt:
      "1% of students have a condition. A screening test detects it 90% of the time when it's present, and gives a false positive 5% of the time when it isn't. A randomly chosen student tests positive. What is the probability they actually have the condition?",
    options: ["About 90%", "About 50%", "About 15%", "About 5%"],
    correct: [2],
    explanation:
      "Bayes: P(C|+) = 0.9×0.01 / (0.9×0.01 + 0.05×0.99) = 0.009 / 0.0585 ≈ 15%. The low base rate means most positives are false positives.",
  },
  {
    id: "py-mcq-tuple",
    type: "mcq",
    title: "Choosing a Python data structure",
    points: 5,
    prompt:
      "You want a dictionary that maps (latitude, longitude) pairs to campus building names, e.g. `buildings[KEY] = \"Library\"`. Which type can you use for KEY?",
    options: [
      "A list, like [36.14, -86.80]",
      "A tuple, like (36.14, -86.80)",
      "Either a list or a tuple",
      "Neither; dictionary keys must be strings or numbers.",
    ],
    correct: [1],
    explanation: "Dictionary keys must be hashable. Tuples are immutable and hashable; lists are mutable and raise TypeError: unhashable type: 'list'.",
  },
  {
    id: "sql-regions",
    type: "sql",
    title: "Regional revenue report",
    points: 15,
    prompt: `Write one SQLite query that returns, **for every region that has at least one customer**:

| column | meaning |
|---|---|
| \`region\` | the region |
| \`n_customers\` | all customers in that region |
| \`n_buyers_2025\` | customers with at least one **paid** order dated in 2025 |
| \`revenue_2025\` | total of **paid** 2025 order amounts (0 if none, not NULL) |

Ignore orders with \`status = 'refunded'\`. Sort by \`revenue_2025\` descending, then \`region\` ascending.`,
    schemaDescription: `customers(id INTEGER, name TEXT, region TEXT, signup_date TEXT)
orders(id INTEGER, customer_id INTEGER, order_date TEXT 'YYYY-MM-DD', amount REAL, status TEXT 'paid' | 'refunded')`,
    setupSql: `CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, region TEXT, signup_date TEXT);
CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER, order_date TEXT, amount REAL, status TEXT);
INSERT INTO customers VALUES
 (1,'Ada','NA','2023-02-01'),(2,'Ben','NA','2023-05-11'),(3,'Cy','EMEA','2024-01-09'),
 (4,'Dee','EMEA','2022-11-30'),(5,'Eli','APAC','2024-06-14'),(6,'Fay','APAC','2023-08-08'),
 (7,'Gus','LATAM','2023-03-03'),(8,'Hal','NA','2025-01-20'),(9,'Ivy','EMEA','2025-07-01'),
 (10,'Jo','LATAM','2024-09-09');
INSERT INTO orders VALUES
 (1,1,'2025-01-15',120,'paid'),(2,1,'2025-03-02',80,'paid'),(3,2,'2024-12-30',200,'paid'),
 (4,2,'2025-02-11',50,'refunded'),(5,3,'2025-05-20',300,'paid'),(6,3,'2025-06-01',45.5,'paid'),
 (7,4,'2024-07-07',99,'paid'),(8,5,'2025-08-19',410,'paid'),(9,6,'2025-09-03',60,'paid'),
 (10,6,'2025-09-04',60,'paid'),(11,7,'2024-03-03',150,'paid'),(12,8,'2025-10-10',75,'paid'),
 (13,9,'2026-01-02',500,'paid'),(14,10,'2025-11-11',20,'refunded');`,
    starter: `-- Explore the tables first, e.g.
SELECT * FROM orders LIMIT 5;
`,
    rubric: [
      { criterion: "All 4 regions present incl. LATAM with 0 (LEFT JOIN / filter in ON, not WHERE)", points: 5 },
      { criterion: "Refunded and non-2025 orders excluded correctly", points: 4 },
      { criterion: "n_buyers_2025 uses COUNT(DISTINCT …) (Ada has 2 orders)", points: 3 },
      { criterion: "revenue_2025 is 0 not NULL (COALESCE); correct ordering", points: 2 },
      { criterion: "Readable query", points: 1 },
    ],
    reference: `Expected output:
APAC  | 2 | 2 | 530.0
EMEA  | 3 | 1 | 345.5
NA    | 3 | 2 | 275.0
LATAM | 2 | 0 | 0

Reference solution:
SELECT c.region,
       COUNT(DISTINCT c.id) AS n_customers,
       COUNT(DISTINCT o.customer_id) AS n_buyers_2025,
       COALESCE(SUM(o.amount), 0) AS revenue_2025
FROM customers c
LEFT JOIN orders o
  ON o.customer_id = c.id AND o.status = 'paid'
 AND o.order_date >= '2025-01-01' AND o.order_date < '2026-01-01'
GROUP BY c.region
ORDER BY revenue_2025 DESC, c.region;`,
  },
];

// ═══════════════════════════ TRACK: Data Analyst / Analytics & BI (60 pts) ═══════════════════════════
const ANALYST: Track = {
  id: "analyst",
  name: "Data Analyst / Analytics & BI",
  summary: "Experimentation, product sense and metric design, SQL reporting with window functions, and a stakeholder briefing.",
  questions: [
    {
      id: "da-mcq-peeking",
      type: "mcq",
      title: "Peeking at an A/B test",
      points: 5,
      prompt:
        "A product manager checks an A/B test dashboard every day and plans to stop the test the first day p < 0.05. What is the main problem?",
      options: [
        "Daily checks are good practice: the team catches a winning variant as soon as it appears.",
        "Stopping at the first significant day inflates the false-positive rate well above 5%.",
        "Daily checks lower the test's statistical power, so a real effect becomes harder to see.",
        "Repeated looks bias the p-value toward the control group, hiding real improvements.",
      ],
      correct: [1],
      explanation: "Optional stopping. Fix with a pre-set sample size or a sequential testing method.",
    },
    {
      id: "da-mcq-skew",
      type: "mcq",
      title: "Summarizing a skewed metric",
      points: 5,
      prompt:
        "Revenue per customer is heavily right-skewed: most customers pay $30–80 per month, but a few enterprise accounts pay over $10,000. Leadership asks what a typical customer pays. What should you report?",
      options: [
        "The mean, because it uses each customer's data and so gives the most complete picture.",
        "The median, reported alongside the mean and the share of revenue from enterprise accounts.",
        "The maximum, so leadership can see how much the top accounts are actually paying.",
        "The mode, because the most common value is the most robust measure to outliers.",
      ],
      correct: [1],
    },
    {
      id: "da-mcq-chart",
      type: "mcq",
      title: "Choosing a chart",
      points: 5,
      prompt:
        "You need to show executives how the monthly churn rate of 4 subscription plans has trended over the last 18 months, so they can compare plans. Which chart fits best?",
      options: [
        "One pie chart per month, showing each plan's share of the churned customers.",
        "A stacked bar chart of the number of churned customers per month, by plan.",
        "A line chart with one line per plan, showing each plan's churn rate by month.",
        "A 3D bar chart with plan, month and churn rate on its three axes.",
      ],
      correct: [2],
      explanation: "Rates (not counts) over time, compared across a few series: lines. Pie and stacked counts hide the rate trend.",
    },
    {
      id: "da-sql-monthly",
      type: "sql",
      title: "Monthly revenue with growth",
      points: 15,
      prompt: `Write one SQLite query that returns one row per month of **2025** that has paid orders:

| column | meaning |
|---|---|
| \`month\` | \`'YYYY-MM'\` |
| \`revenue\` | total of **paid** order amounts in the month |
| \`active_customers\` | distinct customers with a paid order in the month |
| \`revenue_per_customer\` | revenue ÷ active_customers, rounded to 2 decimals |
| \`mom_growth_pct\` | % change in revenue vs. the previous month, rounded to 1 decimal (NULL for the first month) |

Ignore refunded orders and orders outside 2025. Sort by \`month\`. *Hint: SQLite supports window functions like \`LAG()\`.*`,
      schemaDescription: `orders(id INTEGER, customer_id INTEGER, order_date TEXT 'YYYY-MM-DD', amount REAL, status TEXT 'paid' | 'refunded')`,
      setupSql: `CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER, order_date TEXT, amount REAL, status TEXT);
INSERT INTO orders VALUES
 (1,101,'2024-12-28',90,'paid'),(2,101,'2025-01-05',120,'paid'),(3,102,'2025-01-17',80,'paid'),
 (4,103,'2025-01-30',200,'refunded'),(5,101,'2025-02-02',60,'paid'),(6,104,'2025-02-14',150,'paid'),
 (7,104,'2025-02-20',50,'paid'),(8,105,'2025-02-27',40,'paid'),(9,102,'2025-03-03',300,'paid'),
 (10,106,'2025-03-09',25,'refunded'),(11,101,'2025-03-21',75,'paid'),(12,107,'2025-04-02',110,'paid'),
 (13,104,'2025-04-11',90,'paid'),(14,108,'2025-04-19',60,'paid'),(15,102,'2025-04-25',40,'paid');`,
      starter: `SELECT * FROM orders ORDER BY order_date LIMIT 5;
`,
      rubric: [
        { criterion: "Month bucketing + filters (paid only, 2025 only: Dec-2024 and refunds excluded)", points: 4 },
        { criterion: "revenue and active_customers correct (COUNT DISTINCT; customer 104 ordered twice in Feb)", points: 4 },
        { criterion: "MoM growth via LAG (or self-join), correct formula, NULL for January", points: 5 },
        { criterion: "Rounding, column names, ordering", points: 1 },
        { criterion: "Readable query (CTE, clear aliases)", points: 1 },
      ],
      reference: `Expected output:
2025-01 | 200.0 | 2 | 100.0 | NULL
2025-02 | 300.0 | 3 | 100.0 | 50.0
2025-03 | 375.0 | 2 | 187.5 | 25.0
2025-04 | 300.0 | 4 | 75.0  | -20.0

Reference solution:
WITH monthly AS (
  SELECT strftime('%Y-%m', order_date) AS month,
         SUM(amount) AS revenue,
         COUNT(DISTINCT customer_id) AS active_customers
  FROM orders
  WHERE status = 'paid' AND order_date >= '2025-01-01' AND order_date < '2026-01-01'
  GROUP BY 1
)
SELECT month, revenue, active_customers,
       ROUND(revenue / active_customers, 2) AS revenue_per_customer,
       ROUND(100.0 * (revenue - LAG(revenue) OVER (ORDER BY month))
             / LAG(revenue) OVER (ORDER BY month), 1) AS mom_growth_pct
FROM monthly ORDER BY month;`,
    },
    {
      id: "da-product-metric",
      type: "written",
      title: "Product sense: measuring a new feature",
      points: 10,
      lengthHint: "150–300 words",
      prompt: `The campus events app just launched a **"Save event"** button, so students can bookmark events they're interested in. The product manager asks you: *how will we know whether this feature is a success?*

In your answer:

1. Define **one primary success metric** precisely: what's counted, over what population, and over what time window.
2. Name **two guardrail metrics** that would warn you the feature is causing harm somewhere else.
3. Explain how you'd tell whether the feature *caused* a change, not just coincided with one.
4. Describe one way your primary metric could look good while the feature is actually failing.`,
      rubric: [
        { criterion: "Primary metric is precise (numerator, denominator, window) and tied to the real goal (attendance), not just saves", points: 3 },
        { criterion: "Two sensible guardrails (e.g. RSVPs/attendance overall, time to find events, app retention, notification opt-outs)", points: 2 },
        { criterion: "Causal design: A/B test or staged rollout, unit of randomization, duration/novelty, or a credible alternative", points: 3 },
        { criterion: "A real failure mode for the metric (saves without attendance, novelty spike, cannibalized RSVPs)", points: 2 },
      ],
      reference: `Strong answers anchor on the goal behind the feature: more students attending events they care about.
Good primary metrics: % of weekly active students who attend (check in / RSVP) at least one event they saved, or
event attendance per active student, over a fixed window (e.g. 28 days). "Number of saves" alone is a vanity metric
(partial credit at most). Look for: randomize by student, not by event; run long enough to get past the novelty
spike; watch whether saves replace RSVPs instead of adding to them.`,
    },
    {
      id: "da-case-briefing",
      type: "dataset",
      title: "Applied case: churn briefing for leadership",
      points: 20,
      ...DATASET,
      prompt: `The Head of Customer Success wants a **one-page churn briefing** before next week's leadership meeting.

\`subscriptions.csv\` (~1,200 rows) has one row per customer: plan, region, seats, monthly fee, discount, tenure, support tickets in the last 90 days, days since last login, and \`churned\` (1 = cancelled).

Using Python in the editor below (pandas and numpy are available, and the file is already in the working directory):

1. **Clean** the data. Note any data-quality problems and how you handled them.
2. **Build the KPI tables** a dashboard would show: overall churn rate; churn rate by plan, by region and by a tenure band you define; and **monthly revenue at risk** (the fees of churned customers).
3. **Find the segment** leadership should focus on, and back it up with numbers.
4. **Write the briefing** in the box below the editor.

Print your tables. Charts aren't needed: describe in the write-up which chart you'd put on the dashboard for each table.`,
      starter: `import pandas as pd

df = pd.read_csv("subscriptions.csv")
print(df.shape)
print(df.head())
`,
      writeupPrompt:
        "Briefing (200–350 words, written for a non-technical executive): the headline numbers, the segment to focus on and why, one concrete recommendation with how you'd measure whether it worked, and any data caveats.",
      rubric: [
        { criterion: "Cleaning: duplicates, plan labels, invalid tenure, fee outlier, missing values handled and noted", points: 5 },
        { criterion: "KPIs correct: churn rates by segment, revenue at risk computed on clean data", points: 6 },
        { criterion: "Segment insight backed by numbers (e.g. inactive customers on the high-risk plan), not just one cut", points: 4 },
        { criterion: "Briefing: clear for executives, actionable recommendation with a success metric, caveats", points: 5 },
      ],
      reference: `${DATASET_ISSUES}
Strong answers: bucket days_since_last_login and tenure; show the segment where the high-risk plan meets the strongest driver churns far above
average; quantify revenue at risk (note the 99999 fee would distort it badly if not handled); recommend e.g. a
re-engagement campaign for customers inactive > N days, measured with a holdout group. Penalize claims that region matters.`,
    },
  ],
};

// ═══════════════════════════════ TRACK: Data Scientist / ML (60 pts) ═══════════════════════════════
const SCIENTIST: Track = {
  id: "scientist",
  name: "Data Scientist / ML",
  summary: "Modeling pitfalls, probability, evaluation metrics in Python, measuring a model's real impact, and a churn modeling case.",
  questions: [
    {
      id: "mcq-leakage",
      type: "mcq",
      title: "Data leakage",
      points: 5,
      prompt: "Which of the following introduce data leakage? Select all that apply.",
      options: [
        "Fitting a StandardScaler on the full dataset before the train/test split.",
        "Using a feature 'days_until_cancellation' to predict whether a customer churns.",
        "Tuning hyperparameters with cross-validation inside the training set.",
        "Imputing missing values with the median of the training set, then applying that value to the test set.",
      ],
      correct: [0, 1],
      explanation: "(A) leaks test-set statistics; (B) is only known after the outcome. (C) and (D) are correct practice.",
    },
    {
      id: "mcq-imbalance",
      type: "mcq",
      title: "Evaluating an imbalanced classifier",
      points: 5,
      prompt:
        "A fraud model is evaluated on data where 1% of transactions are fraudulent. It reaches 99% accuracy. What is the most appropriate next step?",
      options: [
        "The model is ready, since 99% accuracy is excellent for fraud detection.",
        "Check precision and recall, since predicting 'not fraud' always also scores 99%.",
        "Raise the decision threshold to 0.9 so the model is more confident when it flags fraud.",
        "Switch the evaluation metric to R², which handles rare classes better than accuracy.",
      ],
      correct: [1],
    },
    {
      id: "mcq-knn",
      type: "mcq",
      title: "Bias–variance trade-off",
      points: 5,
      prompt: "In k-nearest neighbors classification, what typically happens as k increases from 1 to a large value?",
      options: [
        "Bias decreases and variance increases.",
        "Bias increases and variance decreases.",
        "Both bias and variance decrease.",
        "Neither changes; k mainly affects runtime.",
      ],
      correct: [1],
    },
    {
      id: "ds-mcq-dice",
      type: "mcq",
      title: "Probability: conditional dice",
      points: 5,
      prompt: "You roll two fair six-sided dice. Given that **at least one** of them shows a 6, what is the probability that **both** show a 6?",
      options: ["1/6", "1/11", "1/12", "1/36"],
      correct: [1],
      explanation:
        "11 of the 36 equally likely outcomes contain at least one 6, and exactly 1 of those is (6, 6), so the answer is 1/11. 1/6 is the common wrong answer (it conditions on a specific die).",
    },
    {
      id: "ds-mcq-supervised",
      type: "mcq",
      title: "Supervised or unsupervised?",
      points: 5,
      prompt: "Which of these is an **unsupervised** learning problem?",
      options: [
        "Predict whether a student will graduate in 4 years, using past students' records with known outcomes.",
        "Group students into segments by their course-taking patterns, with no predefined labels.",
        "Predict a student's GPA from their weekly study hours.",
        "Classify emails as spam or not, using a set of labeled examples.",
      ],
      correct: [1],
      explanation: "Only (B) has no target label to learn from; it's clustering. The others learn from known outcomes.",
    },
    {
      id: "py-metrics",
      type: "python",
      title: "Classification metrics from scratch",
      points: 10,
      prompt: `Implement \`confusion_metrics(y_true, y_pred)\` **without using scikit-learn or numpy**.

- Inputs are equal-length lists of 0/1 labels (1 = positive class).
- Return a dict with keys \`tp, fp, fn, tn, precision, recall, f1\`.
- When a metric's denominator is zero, return \`0.0\` for that metric. Don't raise an error.
- Raise a \`ValueError\` if the inputs have different lengths or contain values other than 0/1.

Click **Run tests** to check your code against the visible tests. Evaluators will also run additional hidden cases.`,
      starter: `def confusion_metrics(y_true, y_pred):
    # TODO: implement
    pass


# Scratch space: try it out
print(confusion_metrics([1, 0, 1, 1, 0], [1, 0, 0, 1, 1]))
`,
      tests: `def _close(a, b):
    return abs(a - b) < 1e-9

m = confusion_metrics([1, 0, 1, 1, 0], [1, 0, 0, 1, 1])
assert (m["tp"], m["fp"], m["fn"], m["tn"]) == (2, 1, 1, 1), f"counts wrong: {m}"
assert _close(m["precision"], 2/3) and _close(m["recall"], 2/3) and _close(m["f1"], 2/3), f"metrics wrong: {m}"

m = confusion_metrics([0, 0, 0], [0, 0, 0])
assert m["precision"] == 0.0 and m["recall"] == 0.0 and m["f1"] == 0.0, "zero-division case"

print("All visible tests passed ✅")
`,
      rubric: [
        { criterion: "Correct tp/fp/fn/tn counts", points: 3 },
        { criterion: "Correct precision, recall, F1 incl. zero-denominator handling", points: 3 },
        { criterion: "Input validation (length mismatch, non-binary values → ValueError)", points: 2 },
        { criterion: "Readable, idiomatic code (naming, no needless complexity)", points: 2 },
      ],
      reference: `Hidden cases to try (paste into "append extra code" and Run):
assert confusion_metrics([1,1],[1,1])["f1"] == 1.0
assert confusion_metrics([1,0],[0,0])["recall"] == 0.0
try: confusion_metrics([1],[1,0]); raise SystemExit("no ValueError for length")
except ValueError: pass
try: confusion_metrics([2],[1]); raise SystemExit("no ValueError for label")
except ValueError: pass
print("hidden ok")`,
    },
    {
      id: "ds-product-impact",
      type: "written",
      title: "Product sense: does the model actually help?",
      points: 10,
      lengthHint: "150–300 words",
      prompt: `You built a model that predicts which subscribers will churn next month. Its offline ROC-AUC is 0.80. The retention team plans to email a **20% discount** to every customer the model flags.

1. Is ROC-AUC the right number for choosing which customers to flag? If not, what would you use to set the threshold, and why?
2. After launch, how would you measure the model's **real business impact**? Be specific about the comparison.
3. Name two things that could make the impact look **better or worse than it really is**.`,
      rubric: [
        { criterion: "Threshold chosen from costs and benefits (discount cost vs. saved revenue), team capacity, or precision@k, not AUC alone", points: 3 },
        { criterion: "Impact measured against a randomized holdout of flagged customers who get no discount (uplift, not prediction accuracy)", points: 4 },
        { criterion: "Two real pitfalls (discounts given to customers who'd have stayed anyway, delayed churn, seasonality, feedback loop on future training data)", points: 3 },
      ],
      reference: `Key insight: the business question is uplift ("does the discount change the outcome?"), not "can we predict churn?".
A model with great AUC can still lose money if it mostly flags customers who would churn anyway (or stay anyway).
Look for: holdout/control among flagged customers; net revenue (saved fees minus discount cost) as the success
metric; awareness that training on post-launch data is contaminated by the intervention.`,
    },
    {
      id: "case-churn",
      type: "dataset",
      title: "Applied case: modeling subscription churn",
      points: 15,
      ...DATASET,
      prompt: `You've joined the analytics team of a B2B software company. Leadership wants to know **what drives customer churn and which customers to target**.

\`subscriptions.csv\` (~1,200 rows) has one row per customer: plan, region, seats, monthly fee, discount, tenure, support tickets in the last 90 days, days since last login, and \`churned\` (1 = cancelled).

Using Python in the editor below (pandas, numpy and scikit-learn are available, and the file is already in the working directory):

1. **Inspect and clean** the data. Find any data-quality problems and fix them, and document what you did.
2. **Explore** the relationship between churn and the available features.
3. **Build and evaluate** a model that flags customers at risk. Compare it to a simple baseline and justify your evaluation metric.
4. **Write up** your findings in the box below the editor.

Your code and its output are saved. Evaluators read both the code and the write-up.`,
      starter: `import pandas as pd

df = pd.read_csv("subscriptions.csv")
print(df.shape)
print(df.head())
print(df.dtypes)
`,
      writeupPrompt:
        "Write-up (200–350 words): (1) the data issues you found and how you handled them, (2) the strongest churn drivers and your evidence, (3) your model, how you evaluated it against a baseline, and why you chose that metric, (4) one concrete recommendation for the business and its caveats.",
      rubric: [
        { criterion: "Data quality: finds and handles duplicates, missing values, bad plan labels, negative tenure, fee outlier", points: 4 },
        { criterion: "Exploration: quantifies churn by plan, inactivity and tickets with sensible comparisons", points: 3 },
        { criterion: "Modeling: holdout/CV, no leakage, baseline comparison, metric suited to a ~27% positive rate", points: 5 },
        { criterion: "Communication: clear, accurate write-up with an actionable, caveated recommendation", points: 2 },
        { criterion: "Code quality and reproducibility", points: 1 },
      ],
      reference: `${DATASET_ISSUES}
A logistic regression typically reaches ROC-AUC ≈ 0.75–0.80. Watch for candidates who claim region matters
or who report only accuracy.`,
    },
  ],
};

// ═══════════════════════════════ TRACK: Data Engineer (60 pts) ═══════════════════════════════
const ENGINEER: Track = {
  id: "engineer",
  name: "Data Engineer",
  summary: "Pipeline reliability, dimensional modeling, deduplicating event data in SQL, and building a validated load step in Python.",
  questions: [
    {
      id: "de-mcq-idempotent",
      type: "mcq",
      title: "Safe retries",
      points: 5,
      prompt:
        "A daily job loads yesterday's orders into a warehouse table. It fails halfway through and the scheduler retries it. Which design makes the retry safe?",
      options: [
        "Append the rows again; duplicates can be filtered out later in the reporting layer.",
        "Make reruns replace the day's data: overwrite its partition or MERGE on the key.",
        "Truncate the table and reload the full order history on each run.",
        "Add a delay before the retry so the warehouse has time to recover.",
      ],
      correct: [1],
      explanation: "Idempotent loads: a rerun gives the same result. Full reloads also work but don't scale, which is the trap.",
    },
    {
      id: "de-mcq-star",
      type: "mcq",
      title: "Dimensional modeling",
      points: 5,
      prompt: "In a star schema for an online store, which of these tables is a **fact** table?",
      options: [
        "customers: one row per customer, with name, region and signup date",
        "products: one row per product, with category and list price",
        "order_lines: one row per item sold, with quantity, price and keys",
        "calendar: one row per date, with weekday, month and fiscal quarter",
      ],
      correct: [2],
    },
    {
      id: "de-mcq-scd",
      type: "mcq",
      title: "Slowly changing dimensions",
      points: 5,
      prompt:
        "Analysts need revenue by the customer's region **at the time of each order**, even when customers later move. How should the customer dimension handle a region change?",
      options: [
        "Type 1: overwrite the region with the new value whenever a customer moves.",
        "Type 2: add a new row for each change, with valid_from and valid_to dates.",
        "Delete the customer's row and re-insert it with the new region and a new key.",
        "Keep the current region on the customer and ask analysts to filter orders by date.",
      ],
      correct: [1],
    },
    {
      id: "de-sql-dedupe",
      type: "sql",
      title: "Deduplicating an event stream",
      points: 20,
      prompt: `\`raw_events\` is loaded from a message queue that delivers **at least once**, so the same \`event_id\` can arrive several times. Producers sometimes resend a corrected version.

Write one SQLite query that returns the clean event table: **exactly one row per \`event_id\`**, keeping the copy with the **latest \`ingested_at\`**. If two copies have the same \`ingested_at\`, keep the one with the higher \`payload_version\`.

- Drop events with a NULL \`user_id\`.
- Return \`event_id, user_id, event_type, event_ts, payload_version\`.
- Sort by \`event_ts\`, then \`event_id\`.`,
      schemaDescription: `raw_events(event_id TEXT, user_id INTEGER, event_type TEXT, event_ts TEXT, ingested_at TEXT, payload_version INTEGER)`,
      setupSql: `CREATE TABLE raw_events (event_id TEXT, user_id INTEGER, event_type TEXT, event_ts TEXT, ingested_at TEXT, payload_version INTEGER);
INSERT INTO raw_events VALUES
 ('e1',1,'signup','2025-03-01 09:00','2025-03-01 09:05',1),
 ('e2',1,'purchase','2025-03-01 10:00','2025-03-01 10:02',1),
 ('e2',1,'purchase','2025-03-01 10:00','2025-03-01 11:00',2),
 ('e3',2,'signup','2025-03-01 10:30','2025-03-01 10:31',1),
 ('e4',NULL,'page_view','2025-03-01 10:45','2025-03-01 10:46',1),
 ('e5',2,'purchase','2025-03-01 11:00','2025-03-01 11:01',1),
 ('e5',2,'refund','2025-03-01 11:00','2025-03-01 11:01',2),
 ('e6',3,'signup','2025-03-02 08:00','2025-03-02 08:00',1),
 ('e6',3,'signup','2025-03-02 08:00','2025-03-01 23:59',3);`,
      starter: `SELECT * FROM raw_events ORDER BY event_id, ingested_at;
`,
      rubric: [
        { criterion: "ROW_NUMBER() (or equivalent) partitioned by event_id, ordered by ingested_at DESC", points: 7 },
        { criterion: "Tie-break on payload_version DESC (e5 → 'refund'); latest ingest wins over higher version (e6 → v1)", points: 4 },
        { criterion: "NULL user_id dropped (e4)", points: 3 },
        { criterion: "Correct columns and ordering", points: 3 },
        { criterion: "Readable query", points: 3 },
      ],
      reference: `Expected output (5 rows):
e1 | 1 | signup   | 2025-03-01 09:00 | 1
e2 | 1 | purchase | 2025-03-01 10:00 | 2
e3 | 2 | signup   | 2025-03-01 10:30 | 1
e5 | 2 | refund   | 2025-03-01 11:00 | 2
e6 | 3 | signup   | 2025-03-02 08:00 | 1

Reference solution:
WITH ranked AS (
  SELECT *, ROW_NUMBER() OVER (
           PARTITION BY event_id
           ORDER BY ingested_at DESC, payload_version DESC) AS rn
  FROM raw_events
  WHERE user_id IS NOT NULL
)
SELECT event_id, user_id, event_type, event_ts, payload_version
FROM ranked WHERE rn = 1
ORDER BY event_ts, event_id;

Common mistakes: GROUP BY event_id with MAX(ingested_at) and bare columns (SQLite allows it but picks
arbitrary values on ties); ordering by payload_version first.`,
    },
    {
      id: "de-case-pipeline",
      type: "dataset",
      title: "Applied case: a validated load step",
      points: 25,
      ...DATASET,
      prompt: `\`subscriptions.csv\` arrives every night from the billing system and is loaded into the warehouse. Downstream dashboards have broken twice because of bad data, so your job is to write the **validation and cleaning step** that runs before the load.

Using Python in the editor below (pandas and numpy are available, and the file is already in the working directory):

1. Implement \`clean(raw) -> (clean_df, rejects_df)\`:
   - Enforce a schema: expected columns and types, and allowed values for \`plan\` and \`region\`.
   - Normalize what can safely be fixed, such as label casing and whitespace.
   - Reject rows that can't be trusted (e.g. impossible values) into \`rejects_df\`, with a \`reason\` column.
   - Remove exact duplicates, and make sure \`customer_id\` is unique in the output.
2. Make it **idempotent**: running \`clean()\` on its own output must change nothing.
3. Print a short data-quality report: row counts in, out and rejected, by reason.
4. Answer the design questions in the box below the editor.`,
      starter: `import pandas as pd

EXPECTED_COLUMNS = [
    "customer_id", "signup_month", "region", "plan", "seats", "monthly_fee",
    "discount_pct", "tenure_months", "support_tickets_90d", "days_since_last_login", "churned",
]
ALLOWED_PLANS = {"basic", "pro", "enterprise"}
ALLOWED_REGIONS = {"AMER", "EMEA", "APAC", "LATAM"}


def clean(raw: pd.DataFrame) -> tuple[pd.DataFrame, pd.DataFrame]:
    """Return (clean_df, rejects_df). rejects_df keeps the original columns plus a 'reason' column."""
    # TODO
    raise NotImplementedError


raw = pd.read_csv("subscriptions.csv")
clean_df, rejects = clean(raw)
print(f"{len(raw)} rows in -> {len(clean_df)} clean, {len(rejects)} rejected")
print(rejects["reason"].value_counts())

# Idempotency check: cleaning clean data must change nothing
again, again_rejects = clean(clean_df)
assert again.equals(clean_df) and len(again_rejects) == 0, "clean() is not idempotent"
print("Idempotency check passed ✅")
`,
      writeupPrompt:
        "Design questions (150–300 words): (1) which checks should fail the whole load versus only reject rows, and why; (2) how you'd schedule and monitor this job, and what you'd alert on; (3) how you'd handle the billing system adding or renaming a column; (4) how you'd backfill a week of data after a bug fix without creating duplicates.",
      rubric: [
        { criterion: "Validation coverage: schema/columns, types, plan & region domains, ranges (negative tenure, fee outlier), missing values", points: 8 },
        { criterion: "Rejects with clear reasons; normalization vs. rejection choices are sensible; unique customer_id", points: 5 },
        { criterion: "Idempotent and deterministic (passes the check; no order-dependent dedupe)", points: 4 },
        { criterion: "Design answers: fail-vs-reject thresholds, monitoring/alerts, schema evolution, idempotent backfill", points: 5 },
        { criterion: "Code quality: readable, testable functions, no hard-coded row positions", points: 3 },
      ],
      reference: `${DATASET_ISSUES}
Expected handling: normalize "Pro"/"BASIC"/"pro " → lowercase stripped (fix, don't reject); drop the 12 exact
duplicates; reject tenure_months < 0 and the 99999 fee (reason e.g. "fee_out_of_range"); blank region → reject or
map to "UNKNOWN" (either is fine if explained); blank days_since_last_login is a legitimate null (never logged in?)
and arguably should NOT be rejected. A strong candidate fails the whole load on missing columns or a large
reject rate (e.g. > 5%), and rejects individual rows otherwise.`,
    },
  ],
};

export const ASSESSMENT: Assessment = {
  title: "Data Science Technical Assessment",
  description:
    "A shared core section on statistics and SQL, followed by questions tailored to the role you're applying for.",
  defaultTimeLimitMinutes: 150,
  instructions: [
    "Pick the role you're applying for below. Your questions depend on it, and you can't change it after you start.",
    "Your answers save automatically as you work. If you close the tab you can come back with the same link, but the timer keeps running.",
    "Python and SQL run directly in your browser. You don't need to install anything. The first Python run takes a few seconds to load.",
    "You may look things up in official documentation (pandas, scikit-learn, Python, SQL).",
    "When the timer reaches zero, your answers are submitted automatically.",
    "To keep the test fair, we record how long you spend on each question, when you copy or paste text, and when you leave this tab. Evaluators see this alongside your answers.",
  ],
  rules: [
    "AI tools are not permitted. Do not use ChatGPT, Claude, Gemini, Copilot or any other AI assistant, chatbot or AI code-completion tool at any point during this assessment, including on another device.",
    "Work alone. Do not get help from other people, and do not share the questions or your answers.",
    "Using AI or outside help will disqualify your submission.",
  ],
  core: slotted(CORE as Question[]),
  tracks: [ANALYST, SCIENTIST, ENGINEER].map((t) => ({ ...t, questions: slotted(t.questions as Question[]) })),
};

/** Turn each question that has versions in variants.ts into a slot: [original, ...variants]. */
function slotted(questions: Question[]): Entry[] {
  return questions.map((q) => {
    const more = [...(VARIANTS[q.id] ?? []), ...(APPLIED_VARIANTS[q.id] ?? [])];
    return more.length ? { slot: q.id, variants: [q, ...more] } : q;
  });
}

export function isSlot(e: Entry): e is Slot {
  return "variants" in e;
}

export function variantsOf(e: Entry): Question[] {
  return isSlot(e) ? e.variants : [e];
}

/** One representative question per position (the original). Used for summaries and legacy candidates. */
export function firstVariants(entries: Entry[]): Question[] {
  return entries.map((e) => variantsOf(e)[0]);
}

/** Track used for candidates who started before roles existed. */
const LEGACY_TRACK = "scientist";

export function trackFor(roleId: string | null | undefined): Track | null {
  return ASSESSMENT.tracks.find((t) => t.id === roleId) ?? null;
}

/** Display name for a candidate's role. Candidates who started before roles existed get the legacy track. */
export function roleLabel(roleId: string | null | undefined, started: boolean): string {
  const t = trackFor(roleId);
  if (t) return t.name;
  return started ? `${trackFor(LEGACY_TRACK)!.name} (started before role selection)` : "Not chosen yet";
}

/** The positions in a role's test: core first, then the role's track. */
export function entriesFor(roleId: string | null | undefined): Entry[] {
  const track = trackFor(roleId) ?? trackFor(LEGACY_TRACK)!;
  return [...ASSESSMENT.core, ...track.questions];
}

/** Draw one question per position for a role. `pick(n)` returns a random integer in [0, n). */
export function drawQuestionIds(roleId: string, pick: (n: number) => number): string[] {
  return entriesFor(roleId).map((e) => {
    const v = variantsOf(e);
    return v[pick(v.length)].id;
  });
}

/**
 * Shuffle each drawn multiple-choice question's options (Fisher–Yates), so the correct option's
 * position carries no signal and candidates can't share "the answer is C".
 */
export function drawOptionOrders(questionIds: string[], pick: (n: number) => number): Record<string, number[]> {
  const byId = new Map(allQuestions().map((q) => [q.id, q]));
  const orders: Record<string, number[]> = {};
  for (const id of questionIds) {
    const q = byId.get(id);
    if (q?.type !== "mcq") continue;
    const order = q.options.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = pick(i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }
    orders[id] = order;
  }
  return orders;
}

/**
 * The exact questions a candidate answers, in order: their saved draw, or (for candidates who
 * started before the question bank existed) the original version of each position.
 */
export function questionsForCandidate(c: Candidate): Question[] {
  const ids = c.meta.questionIds;
  if (!ids?.length) return firstVariants(entriesFor(c.meta.role));
  const byId = new Map(allQuestions().map((q) => [q.id, q]));
  return ids.map((id) => byId.get(id)).filter((q): q is Question => !!q);
}

/** Every question in the bank: core and all tracks, every version. */
export function allQuestions(): Question[] {
  return [...ASSESSMENT.core, ...ASSESSMENT.tracks.flatMap((t) => t.questions)].flatMap(variantsOf);
}

export function maxPoints(questions: Question[]) {
  return questions.reduce((s, q) => s + q.points, 0);
}

/** Strip answer keys, rubrics and evaluator notes before anything is sent to a candidate. */
export function toPublic(q: Question, optionOrder?: number[]): PublicQuestion {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { correct, explanation, rubric, reference, ...rest } = q as Question & {
    correct?: unknown;
    explanation?: unknown;
    rubric?: unknown;
    reference?: unknown;
  };
  if (q.type === "mcq") {
    const identity = q.options.map((_, i) => i);
    const valid = optionOrder?.length === q.options.length && [...optionOrder].sort((a, b) => a - b).every((v, i) => v === i);
    return { ...(rest as Omit<typeof q, "correct">), multiple: q.correct.length > 1, order: valid ? optionOrder! : identity } as PublicQuestion;
  }
  return rest as PublicQuestion;
}
