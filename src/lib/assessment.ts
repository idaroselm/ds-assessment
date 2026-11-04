import type { Assessment, PublicQuestion, Question } from "./types";

/**
 * The assessment content. Edit this file to change questions, points, and rubrics.
 * Answer keys, rubrics and reference notes stay on the server: see toPublic() below.
 *
 * Changing questions after candidates have started is safe as long as you keep
 * question `id`s stable; answers and scores are keyed by id.
 */
export const ASSESSMENT: Assessment = {
  title: "Data Science Technical Assessment",
  description:
    "Statistics and ML concepts, Python, SQL, and a short applied analysis on a real-world-style dataset.",
  defaultTimeLimitMinutes: 120,
  instructions: [
    "Your answers save automatically as you work. If you close the tab you can come back with the same link, but the timer keeps running.",
    "Python and SQL run directly in your browser. You don't need to install anything. The first Python run takes a few seconds to load.",
    "You may use official documentation (pandas, scikit-learn, Python, SQL). Please don't use AI assistants or get help from other people.",
    "When the timer reaches zero, your answers are submitted automatically.",
  ],
  questions: [
    // ───────────────────────────── Multiple choice (20 pts) ─────────────────────────────
    {
      id: "mcq-pvalue",
      type: "mcq",
      title: "Interpreting a p-value",
      points: 4,
      prompt:
        "An A/B test of a new checkout page reports p = 0.03 for the difference in conversion rate (α = 0.05). Which statement is correct?",
      options: [
        "There is a 3% probability that the new page is no better than the old one.",
        "If there were truly no difference, a result at least this extreme would occur about 3% of the time.",
        "There is a 97% probability that the new page is better.",
        "The new page increases conversion by 3 percentage points.",
      ],
      correct: [1],
      explanation: "A p-value is P(data at least this extreme | H0), not P(H0 | data).",
    },
    {
      id: "mcq-leakage",
      type: "mcq",
      title: "Data leakage",
      points: 4,
      prompt: "Which of the following introduce data leakage? Select all that apply.",
      options: [
        "Fitting a StandardScaler on the full dataset before the train/test split.",
        "Using a feature 'days_until_cancellation' to predict whether a customer churns.",
        "Tuning hyperparameters with cross-validation on the training set only.",
        "Imputing missing values with the median of the training set, then applying that value to the test set.",
      ],
      correct: [0, 1],
      explanation:
        "(A) leaks test-set statistics; (B) is only known after the outcome. (C) and (D) are correct practice.",
    },
    {
      id: "mcq-imbalance",
      type: "mcq",
      title: "Evaluating an imbalanced classifier",
      points: 4,
      prompt:
        "A fraud model is evaluated on data where 1% of transactions are fraudulent. It reaches 99% accuracy. What is the most appropriate next step?",
      options: [
        "Ship it. 99% accuracy is excellent.",
        "Check precision, recall and the PR curve, because a model that predicts 'not fraud' for every transaction also gets 99%.",
        "Increase the decision threshold to 0.9 to make the model more confident.",
        "Switch to R² as the evaluation metric.",
      ],
      correct: [1],
    },
    {
      id: "mcq-knn",
      type: "mcq",
      title: "Bias–variance trade-off",
      points: 4,
      prompt: "In k-nearest neighbors classification, what typically happens as k increases from 1 to a large value?",
      options: [
        "Bias decreases and variance increases.",
        "Bias increases and variance decreases.",
        "Both bias and variance decrease.",
        "Neither changes; k only affects runtime.",
      ],
      correct: [1],
    },
    {
      id: "mcq-leftjoin",
      type: "mcq",
      title: "SQL join semantics",
      points: 4,
      prompt:
        "Query: SELECT c.id, o.amount FROM customers c LEFT JOIN orders o ON o.customer_id = c.id WHERE o.status = 'paid'. What happens to customers who have no orders?",
      options: [
        "They appear once with amount = NULL.",
        "They are excluded, because the WHERE filter removes rows where o.status is NULL. The LEFT JOIN effectively becomes an INNER JOIN.",
        "They appear with amount = 0.",
        "The query raises an error.",
      ],
      correct: [1],
      explanation: "Move the condition into the ON clause to keep unmatched customers.",
    },

    // ───────────────────────────── Python (20 pts) ─────────────────────────────
    {
      id: "py-metrics",
      type: "python",
      title: "Classification metrics from scratch",
      points: 20,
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
        { criterion: "Correct tp/fp/fn/tn counts", points: 5 },
        { criterion: "Correct precision, recall, F1 incl. zero-denominator handling", points: 6 },
        { criterion: "Input validation (length mismatch, non-binary values → ValueError)", points: 4 },
        { criterion: "Readable, idiomatic code (naming, no needless complexity)", points: 5 },
      ],
      reference: `Hidden cases to try (paste below the candidate's code and Run):
assert confusion_metrics([1,1],[1,1])["f1"] == 1.0
assert confusion_metrics([1,0],[0,0])["recall"] == 0.0
try: confusion_metrics([1],[1,0]); raise SystemExit("no ValueError for length")
except ValueError: pass
try: confusion_metrics([2],[1]); raise SystemExit("no ValueError for label")
except ValueError: pass
print("hidden ok")`,
    },

    // ───────────────────────────── SQL (20 pts) ─────────────────────────────
    {
      id: "sql-regions",
      type: "sql",
      title: "Regional revenue report",
      points: 20,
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
        { criterion: "All 4 regions present incl. LATAM with 0 (LEFT JOIN / filter in ON, not WHERE)", points: 6 },
        { criterion: "Refunded and non-2025 orders excluded correctly", points: 5 },
        { criterion: "n_buyers_2025 uses COUNT(DISTINCT …) (Ada has 2 orders)", points: 4 },
        { criterion: "revenue_2025 is 0 not NULL (COALESCE); correct ordering", points: 3 },
        { criterion: "Readable query", points: 2 },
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

    // ───────────────────────────── Applied analysis (40 pts) ─────────────────────────────
    {
      id: "case-churn",
      type: "dataset",
      title: "Applied case: subscription churn",
      points: 40,
      datasetUrl: "/datasets/subscriptions.csv",
      datasetFilename: "subscriptions.csv",
      prompt: `You've joined the analytics team of a B2B software company. Leadership wants to know **what drives customer churn and what to do about it**.

\`subscriptions.csv\` (~1,200 rows) has one row per customer: plan, region, seats, monthly fee, discount, tenure, support tickets in the last 90 days, days since last login, and \`churned\` (1 = cancelled).

Using Python in the editor below (pandas, numpy and scikit-learn are available, and the file is already in the working directory):

1. **Inspect and clean** the data. Find any data-quality problems and fix them, and document what you did.
2. **Explore** the relationship between churn and the available features.
3. **Build and evaluate** a simple model or rule that flags customers at risk. Justify your choice of evaluation metric.
4. **Write up** your findings in the box below the editor.

Your code and its output are saved. Evaluators read both the code and the write-up.`,
      starter: `import pandas as pd

df = pd.read_csv("subscriptions.csv")
print(df.shape)
print(df.head())
print(df.dtypes)
`,
      writeupPrompt:
        "Write-up (200–350 words): (1) the data issues you found and how you handled them, (2) the strongest churn drivers and your evidence, (3) your model or approach, how you evaluated it, and why you chose that metric, (4) one concrete recommendation for the business and its caveats.",
      rubric: [
        { criterion: "Data quality: finds and handles duplicates, missing values, bad plan labels, negative tenure, fee outlier", points: 10 },
        { criterion: "Exploration: quantifies churn by plan, inactivity and tickets with sensible comparisons", points: 8 },
        { criterion: "Modeling: holdout/CV, baseline comparison, metric suited to a ~27% positive rate", points: 10 },
        { criterion: "Communication: clear, accurate write-up with an actionable, caveated recommendation", points: 8 },
        { criterion: "Code quality and reproducibility", points: 4 },
      ],
      reference: `Planted data issues: 12 exact duplicate rows; ~40 blank days_since_last_login; ~15 blank region;
6 rows with tenure_months = -1; 8 inconsistent plan labels ("Pro", "BASIC", "pro "); one monthly_fee = 99999.
True drivers (by construction): more days since last login (strongest), more support tickets, basic plan,
shorter tenure; enterprise and discounts are protective. Region has no real effect. Base churn rate ≈ 27%.
A logistic regression typically reaches ROC-AUC ≈ 0.75–0.80. Watch for candidates who claim region matters
or who report only accuracy.`,
    },
  ],
};

/** Strip answer keys, rubrics and evaluator notes before anything is sent to a candidate. */
export function toPublic(q: Question): PublicQuestion {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { correct, explanation, rubric, reference, ...rest } = q as Question & {
    correct?: unknown;
    explanation?: unknown;
    rubric?: unknown;
    reference?: unknown;
  };
  if (q.type === "mcq") return { ...(rest as Omit<typeof q, "correct">), multiple: q.correct.length > 1 } as PublicQuestion;
  return rest as PublicQuestion;
}

export function maxPoints() {
  return ASSESSMENT.questions.reduce((s, q) => s + q.points, 0);
}
