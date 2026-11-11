import type { Question } from "./types";

/**
 * Question bank: alternative versions for each randomized slot.
 *
 * Keys are the id of the slot's ORIGINAL question in assessment.ts. Each candidate gets one
 * question per slot, drawn at random from [original, ...variants] when they press Start.
 *
 * Rules for a fair draw:
 * - Same topic, same difficulty, same points as the original.
 * - Every id is unique across the whole bank.
 * - Once candidates have started, don't delete or rename a variant they may have drawn.
 */
export const VARIANTS: Record<string, Question[]> = {
  // ═════════════════════════════ CORE ═════════════════════════════
  "mcq-pvalue": [
    {
      id: "mcq-ci",
      type: "mcq",
      title: "Interpreting a confidence interval",
      points: 5,
      prompt: "A 95% confidence interval for the mean session length in an app is [12.1, 14.3] minutes. Which statement is correct?",
      options: [
        "95% of users have sessions between 12.1 and 14.3 minutes.",
        "There is a 95% probability that the true mean lies in this specific interval.",
        "If we repeated the sampling many times, about 95% of the intervals built this way would contain the true mean.",
        "The sample mean has a 95% chance of being 13.2 minutes.",
      ],
      correct: [2],
      explanation: "The 95% describes the procedure's long-run coverage, not this particular interval or individual users.",
    },
    {
      id: "mcq-power",
      type: "mcq",
      title: "A non-significant result",
      points: 5,
      prompt:
        "An A/B test of two onboarding flows finds no significant difference (p = 0.40). The test was small and had low statistical power. What can you conclude?",
      options: [
        "The two flows perform the same.",
        "The new flow is worse than the old one.",
        "The result is inconclusive: the test couldn't reliably detect a difference of the size you care about.",
        "Keep running the test and stop as soon as p drops below 0.05.",
      ],
      correct: [2],
      explanation: "Absence of evidence isn't evidence of absence, especially with low power. (D) is optional stopping.",
    },
  ],
  "mcq-aggregation": [
    {
      id: "mcq-confounding",
      type: "mcq",
      title: "Correlation and confounding",
      points: 5,
      prompt:
        "Students who use the campus tutoring center have lower average GPAs than students who don't. A dean concludes that tutoring hurts grades. What is the most likely problem with this conclusion?",
      options: [
        "Nothing. The data shows tutoring lowers GPA.",
        "Selection: students who are already struggling are more likely to seek tutoring, so the groups weren't comparable to begin with.",
        "GPA can't be averaged because it's an ordinal measure.",
        "The sample of tutored students must be too small.",
      ],
      correct: [1],
      explanation: "Prior performance confounds the comparison; you'd need a comparison of similar students (or an experiment).",
    },
    {
      id: "mcq-survivorship",
      type: "mcq",
      title: "Who's missing from the data?",
      points: 5,
      prompt:
        "To learn what makes student clubs last, you study every club that's still active after 5 years and find that most of them hold weekly meetings. What is the main flaw in concluding that weekly meetings help clubs survive?",
      options: [
        "Five years is too short a period to study.",
        "Survivorship bias: you didn't look at the clubs that folded, which may also have held weekly meetings.",
        "Weekly meetings are a categorical variable, so they can't be analyzed.",
        "There's no flaw, since most surviving clubs share the trait.",
      ],
      correct: [1],
    },
  ],
  "mcq-leftjoin": [
    {
      id: "mcq-null-agg",
      type: "mcq",
      title: "NULLs in aggregates",
      points: 5,
      prompt: "Table t has a column x with the values 1, NULL, 3, NULL. What does `SELECT COUNT(*), COUNT(x), AVG(x) FROM t` return?",
      options: ["4, 4, 1.0", "4, 2, 2.0", "2, 2, 2.0", "4, 2, 1.0"],
      correct: [1],
      explanation: "COUNT(*) counts rows; COUNT(x) and AVG(x) ignore NULLs, so AVG = (1 + 3) / 2.",
    },
    {
      id: "mcq-having",
      type: "mcq",
      title: "Filtering aggregated results",
      points: 5,
      prompt: "Which query returns the departments that have more than 5 employees?",
      options: [
        "SELECT dept FROM emp WHERE COUNT(*) > 5 GROUP BY dept;",
        "SELECT dept FROM emp GROUP BY dept HAVING COUNT(*) > 5;",
        "SELECT dept, COUNT(*) > 5 FROM emp GROUP BY dept;",
        "SELECT DISTINCT dept FROM emp WHERE id > 5;",
      ],
      correct: [1],
      explanation: "WHERE filters rows before grouping (no aggregates allowed); HAVING filters groups after.",
    },
  ],
  "mcq-bayes": [
    {
      id: "mcq-at-least-one",
      type: "mcq",
      title: "Probability: at least one failure",
      points: 5,
      prompt:
        "A nightly data pipeline has 3 independent stages. Each stage fails on a given night with probability 10%. What is the probability that at least one stage fails on a given night?",
      options: ["10%", "27.1%", "30%", "0.1%"],
      correct: [1],
      explanation: "1 − P(no failures) = 1 − 0.9³ = 1 − 0.729 = 0.271. Adding to 30% double-counts overlaps.",
    },
    {
      id: "mcq-cards",
      type: "mcq",
      title: "Probability: drawing without replacement",
      points: 5,
      prompt: "You draw 2 cards from a standard 52-card deck without replacement. What is the probability that both are aces?",
      options: ["1/169", "1/221", "1/26", "1/13"],
      correct: [1],
      explanation: "(4/52) × (3/51) = 12/2652 = 1/221. 1/169 = (1/13)² assumes replacement.",
    },
  ],
  "sql-regions": [
    {
      id: "sql-courses",
      type: "sql",
      title: "Enrollment report by major",
      points: 15,
      prompt: `Write one SQLite query that returns, **for every major that has at least one student**:

| column | meaning |
|---|---|
| \`major\` | the major |
| \`n_students\` | all students in that major |
| \`n_enrolled_fa2025\` | students with at least one **enrolled** (not dropped) course in term \`'2025-FA'\` |
| \`credits_fa2025\` | total credits of **enrolled** \`'2025-FA'\` courses (0 if none, not NULL) |

Ignore enrollments with \`status = 'dropped'\` and other terms. Sort by \`credits_fa2025\` descending, then \`major\` ascending.`,
      schemaDescription: `students(id INTEGER, name TEXT, major TEXT)
enrollments(id INTEGER, student_id INTEGER, term TEXT e.g. '2025-FA', course TEXT, credits INTEGER, status TEXT 'enrolled' | 'dropped')`,
      setupSql: `CREATE TABLE students (id INTEGER PRIMARY KEY, name TEXT, major TEXT);
CREATE TABLE enrollments (id INTEGER PRIMARY KEY, student_id INTEGER, term TEXT, course TEXT, credits INTEGER, status TEXT);
INSERT INTO students VALUES
 (1,'Ana','Data Science'),(2,'Bo','Data Science'),(3,'Cal','Economics'),(4,'Dev','Economics'),
 (5,'Eve','Economics'),(6,'Fin','Math'),(7,'Gia','Math'),(8,'Hal','Physics');
INSERT INTO enrollments VALUES
 (1,1,'2025-FA','DS5220',3,'enrolled'),(2,1,'2025-FA','DS5300',3,'enrolled'),(3,2,'2025-FA','DS5220',3,'dropped'),
 (4,2,'2025-SP','DS5100',3,'enrolled'),(5,3,'2025-FA','ECON3010',4,'enrolled'),(6,4,'2025-FA','ECON3010',4,'enrolled'),
 (7,4,'2025-FA','ECON3500',3,'enrolled'),(8,5,'2026-SP','ECON4000',3,'enrolled'),(9,6,'2025-FA','MATH2410',4,'enrolled'),
 (10,7,'2025-FA','MATH2410',4,'dropped'),(11,8,'2025-SP','PHYS1601',4,'enrolled');`,
      starter: `-- Explore the tables first, e.g.
SELECT * FROM enrollments LIMIT 5;
`,
      rubric: [
        { criterion: "All 4 majors present incl. Physics with 0 (LEFT JOIN / filters in ON, not WHERE)", points: 5 },
        { criterion: "Dropped and non-'2025-FA' enrollments excluded correctly", points: 4 },
        { criterion: "n_enrolled_fa2025 uses COUNT(DISTINCT …) (Ana and Dev each have 2 courses)", points: 3 },
        { criterion: "credits_fa2025 is 0 not NULL (COALESCE); correct ordering", points: 2 },
        { criterion: "Readable query", points: 1 },
      ],
      reference: `Expected output:
Economics    | 3 | 2 | 11
Data Science | 2 | 1 | 6
Math         | 2 | 1 | 4
Physics      | 1 | 0 | 0

Reference solution:
SELECT s.major,
       COUNT(DISTINCT s.id) AS n_students,
       COUNT(DISTINCT e.student_id) AS n_enrolled_fa2025,
       COALESCE(SUM(e.credits), 0) AS credits_fa2025
FROM students s
LEFT JOIN enrollments e
  ON e.student_id = s.id AND e.term = '2025-FA' AND e.status = 'enrolled'
GROUP BY s.major
ORDER BY credits_fa2025 DESC, s.major;`,
    },
    {
      id: "sql-dues",
      type: "sql",
      title: "Club dues report",
      points: 15,
      prompt: `Write one SQLite query that returns, **for every club that has at least one member**:

| column | meaning |
|---|---|
| \`club\` | the club |
| \`n_members\` | all members of that club |
| \`n_payers\` | members with at least one **completed** payment in the 2025–26 academic year |
| \`dues_collected\` | total of **completed** payments in that year (0 if none, not NULL) |

The 2025–26 academic year runs from **2025-09-01 through 2026-08-31**. Ignore payments with \`status = 'reversed'\`. Sort by \`dues_collected\` descending, then \`club\` ascending.`,
      schemaDescription: `members(id INTEGER, name TEXT, club TEXT)
dues(id INTEGER, member_id INTEGER, paid_on TEXT 'YYYY-MM-DD', amount REAL, status TEXT 'completed' | 'reversed')`,
      setupSql: `CREATE TABLE members (id INTEGER PRIMARY KEY, name TEXT, club TEXT);
CREATE TABLE dues (id INTEGER PRIMARY KEY, member_id INTEGER, paid_on TEXT, amount REAL, status TEXT);
INSERT INTO members VALUES
 (1,'Ari','Chess'),(2,'Bea','Chess'),(3,'Cole','Robotics'),(4,'Dina','Robotics'),
 (5,'Eli','Robotics'),(6,'Fox','Film'),(7,'Gus','Debate'),(8,'Hana','Debate');
INSERT INTO dues VALUES
 (1,1,'2025-09-05',20,'completed'),(2,1,'2026-01-10',20,'completed'),(3,2,'2025-08-30',20,'completed'),
 (4,2,'2025-10-01',20,'reversed'),(5,3,'2025-09-15',35,'completed'),(6,4,'2026-02-02',35,'completed'),
 (7,5,'2026-09-01',35,'completed'),(8,6,'2025-11-11',15,'reversed'),(9,7,'2026-03-03',10,'completed'),
 (10,7,'2026-04-04',12.5,'completed');`,
      starter: `-- Explore the tables first, e.g.
SELECT * FROM dues LIMIT 5;
`,
      rubric: [
        { criterion: "All 4 clubs present incl. Film with 0 (LEFT JOIN / filters in ON, not WHERE)", points: 5 },
        { criterion: "Reversed and out-of-year payments excluded (Bea's 2025-08-30, Eli's 2026-09-01)", points: 4 },
        { criterion: "n_payers uses COUNT(DISTINCT …) (Ari and Gus each paid twice)", points: 3 },
        { criterion: "dues_collected is 0 not NULL (COALESCE); correct ordering", points: 2 },
        { criterion: "Readable query", points: 1 },
      ],
      reference: `Expected output:
Robotics | 3 | 2 | 70.0
Chess    | 2 | 1 | 40.0
Debate   | 2 | 1 | 22.5
Film     | 1 | 0 | 0

Reference solution:
SELECT m.club,
       COUNT(DISTINCT m.id) AS n_members,
       COUNT(DISTINCT d.member_id) AS n_payers,
       COALESCE(SUM(d.amount), 0) AS dues_collected
FROM members m
LEFT JOIN dues d
  ON d.member_id = m.id AND d.status = 'completed'
 AND d.paid_on >= '2025-09-01' AND d.paid_on < '2026-09-01'
GROUP BY m.club
ORDER BY dues_collected DESC, m.club;`,
    },
  ],

  // ═════════════════════════════ ANALYST ═════════════════════════════
  "da-mcq-peeking": [
    {
      id: "da-mcq-many-metrics",
      type: "mcq",
      title: "Many metrics, one winner",
      points: 5,
      prompt:
        "An A/B test tracked 20 metrics. One of them shows p = 0.03; the other 19 show no significant change. The product manager wants to announce a win on that metric. What's the best response?",
      options: [
        "Announce it. p = 0.03 is below 0.05.",
        "Treat it as exploratory: with 20 metrics at α = 0.05, about one false positive is expected by chance. Confirm it with a pre-registered follow-up test or a multiple-comparison correction.",
        "Drop the other 19 metrics from the report so the result is clearer.",
        "Lower α to 0.01 for that metric only, after the fact.",
      ],
      correct: [1],
    },
    {
      id: "da-mcq-srm",
      type: "mcq",
      title: "An unexpected split",
      points: 5,
      prompt:
        "An A/B test was configured to split users 50/50. After a week the dashboard shows 10,000 users in control and 9,000 in treatment, and treatment's conversion rate is significantly higher. What should you do first?",
      options: [
        "Report the win. Samples don't need to be exactly equal.",
        "Investigate the sample ratio mismatch: a split this far from 50/50 suggests a bug in assignment or logging that could bias the result.",
        "Randomly drop 1,000 control users to balance the groups, then re-run the analysis.",
        "Extend the test until the groups are equal in size.",
      ],
      correct: [1],
      explanation: "A 10,000 / 9,000 split is extremely unlikely by chance under 50/50; results can't be trusted until it's explained.",
    },
  ],
  "da-mcq-skew": [
    {
      id: "da-mcq-pct-points",
      type: "mcq",
      title: "Percent vs. percentage points",
      points: 5,
      prompt: "Monthly churn fell from 10% to 8%. Which statement describes this accurately?",
      options: [
        "Churn fell by 2%.",
        "Churn fell by 20 percentage points.",
        "Churn fell by 2 percentage points, which is a 20% relative decrease.",
        "Churn fell by 8%.",
      ],
      correct: [2],
    },
    {
      id: "da-mcq-small-n",
      type: "mcq",
      title: "Small denominators",
      points: 5,
      prompt:
        "A dashboard ranks campus event types by conversion rate (RSVP → attended). The top entry is \"Pottery night\" at 100%, ahead of \"Career fair\" at 64%. What's the most likely issue?",
      options: [
        "None. Pottery night is clearly the best format.",
        "Pottery night probably has very few RSVPs, so its rate is unreliable. Show counts or confidence intervals, or set a minimum sample size for the ranking.",
        "Conversion rates can't be compared across event types.",
        "The career fair's rate must be wrong.",
      ],
      correct: [1],
    },
  ],
  "da-mcq-chart": [
    {
      id: "da-mcq-many-parts",
      type: "mcq",
      title: "Comparing many categories",
      points: 5,
      prompt: "You need to show how the student council's budget is split across 12 clubs, so readers can compare the clubs' shares. Which chart fits best?",
      options: [
        "A pie chart with 12 slices.",
        "A horizontal bar chart sorted from largest to smallest share.",
        "A line chart with clubs on the x-axis.",
        "A 3D donut chart.",
      ],
      correct: [1],
      explanation: "Lengths on a common baseline are much easier to compare than 12 angles; sorting makes ranking obvious.",
    },
    {
      id: "da-mcq-truncated-axis",
      type: "mcq",
      title: "Reading a misleading chart",
      points: 5,
      prompt:
        "A bar chart of monthly sign-ups has a y-axis that starts at 950 instead of 0. March (1,010) looks about four times taller than January (965). What's the problem?",
      options: [
        "None. The axis is zoomed in so the differences are visible.",
        "The truncated axis exaggerates the differences: bar length should be proportional to the value, so bars should start at zero (or use a line or dot chart if the small changes matter).",
        "Monthly data should never be shown as bars.",
        "The chart should use a logarithmic axis.",
      ],
      correct: [1],
    },
  ],
  "da-sql-monthly": [
    {
      id: "da-sql-second-order",
      type: "sql",
      title: "Time to second purchase",
      points: 15,
      prompt: `Write one SQLite query that returns one row per customer who has **at least one paid order**:

| column | meaning |
|---|---|
| \`customer_id\` | the customer |
| \`first_order_date\` | date of their first **paid** order |
| \`n_paid_orders\` | number of paid orders |
| \`total_paid\` | total amount of paid orders |
| \`days_to_second_order\` | whole days between their first and second **paid** order (NULL if they have only one; 0 if both were on the same day) |

Ignore refunded orders. If two orders share a date, order them by \`id\`. Sort by \`customer_id\`. *Hint: \`julianday()\` converts a date to a number of days, and SQLite supports window functions like \`ROW_NUMBER()\` and \`LEAD()\`.*`,
      schemaDescription: `orders(id INTEGER, customer_id INTEGER, order_date TEXT 'YYYY-MM-DD', amount REAL, status TEXT 'paid' | 'refunded')`,
      setupSql: `CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER, order_date TEXT, amount REAL, status TEXT);
INSERT INTO orders VALUES
 (1,201,'2025-01-03',50,'paid'),(2,201,'2025-01-20',30,'paid'),(3,201,'2025-03-01',45,'paid'),
 (4,202,'2025-02-10',80,'refunded'),(5,202,'2025-02-15',60,'paid'),(6,203,'2025-01-25',25,'paid'),
 (7,204,'2025-03-05',90,'paid'),(8,204,'2025-03-05',10,'paid'),(9,205,'2025-02-01',40,'refunded');`,
      starter: `SELECT * FROM orders ORDER BY customer_id, order_date;
`,
      rubric: [
        { criterion: "Paid-only filter applied before ranking (202's first paid order is 02-15; 205 excluded)", points: 4 },
        { criterion: "first_order_date, n_paid_orders, total_paid correct", points: 4 },
        { criterion: "Second order via ROW_NUMBER/LEAD (or self-join); correct day difference incl. 0 for 204 and NULL for single-order customers", points: 5 },
        { criterion: "Whole-number days, column names, ordering", points: 1 },
        { criterion: "Readable query (CTE, clear aliases)", points: 1 },
      ],
      reference: `Expected output:
201 | 2025-01-03 | 3 | 125.0 | 17
202 | 2025-02-15 | 1 | 60.0  | NULL
203 | 2025-01-25 | 1 | 25.0  | NULL
204 | 2025-03-05 | 2 | 100.0 | 0

Reference solution:
WITH paid AS (
  SELECT customer_id, order_date, amount,
         ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date, id) AS n
  FROM orders WHERE status = 'paid'
)
SELECT customer_id,
       MIN(order_date) AS first_order_date,
       COUNT(*) AS n_paid_orders,
       SUM(amount) AS total_paid,
       CAST(julianday(MAX(CASE WHEN n = 2 THEN order_date END))
          - julianday(MAX(CASE WHEN n = 1 THEN order_date END)) AS INTEGER) AS days_to_second_order
FROM paid
GROUP BY customer_id
ORDER BY customer_id;

Common mistake: filtering refunds after ranking, which makes 202's "first order" the refunded one.`,
    },
  ],

  // ═════════════════════════════ SCIENTIST ═════════════════════════════
  "mcq-leakage": [
    {
      id: "ds-mcq-time-split",
      type: "mcq",
      title: "Validating a forecast",
      points: 5,
      prompt: "You're building a model to forecast next month's sales from 3 years of monthly data. Which validation approach is appropriate?",
      options: [
        "Random 5-fold cross-validation over all months.",
        "Train on earlier months and validate on later ones (a time-based or rolling-origin split).",
        "Validate on the same months used for training, to maximize data.",
        "Shuffle the months, then hold out the last 20% of the shuffled rows.",
      ],
      correct: [1],
      explanation: "Random splits let the model learn from the future it's being tested on.",
    },
    {
      id: "ds-mcq-future-feature",
      type: "mcq",
      title: "A suspiciously good feature",
      points: 5,
      prompt:
        "A model predicts at signup whether a customer will churn within 30 days. Its best feature is 'number of support tickets filed in the first 30 days', and validation AUC is 0.97. What's the problem?",
      options: [
        "Nothing. Support tickets are a known churn signal.",
        "Leakage: that feature isn't available at signup time, when the prediction has to be made.",
        "The AUC is too high to be computed correctly.",
        "Support tickets should be log-transformed first.",
      ],
      correct: [1],
    },
  ],
  "mcq-imbalance": [
    {
      id: "ds-mcq-recall",
      type: "mcq",
      title: "Choosing the metric to optimize",
      points: 5,
      prompt:
        "A screening model flags patients for a follow-up test. Missing a true case is far more costly than an unnecessary follow-up. Which metric should you prioritize when choosing the decision threshold?",
      options: ["Precision", "Recall (sensitivity)", "Accuracy", "Specificity"],
      correct: [1],
      explanation: "False negatives are the expensive error, so maximize the share of true cases caught (subject to capacity).",
    },
    {
      id: "ds-mcq-roc-vs-pr",
      type: "mcq",
      title: "Great AUC, bad alerts",
      points: 5,
      prompt:
        "An anomaly model has ROC-AUC = 0.95, but only 0.1% of events are true anomalies, and the operations team says almost every alert is a false alarm. What's the best explanation?",
      options: [
        "The ROC-AUC must have been computed incorrectly.",
        "With extreme class imbalance, a high ROC-AUC can coexist with low precision. Evaluate the precision–recall curve and precision at the actual alert threshold.",
        "The model is overfitting, because ROC-AUC above 0.9 always means overfitting.",
        "The team should switch to accuracy, which accounts for imbalance.",
      ],
      correct: [1],
    },
  ],
  "mcq-knn": [
    {
      id: "ds-mcq-ridge",
      type: "mcq",
      title: "Regularization strength",
      points: 5,
      prompt: "In ridge regression, what typically happens as you increase the L2 penalty λ?",
      options: [
        "Coefficients grow, bias decreases and variance increases.",
        "Coefficients shrink toward zero, bias increases and variance decreases.",
        "Coefficients become exactly zero, so features are removed.",
        "Nothing changes except training time.",
      ],
      correct: [1],
      explanation: "L2 shrinks coefficients but rarely to exactly zero (that's L1 / lasso).",
    },
    {
      id: "ds-mcq-overfit",
      type: "mcq",
      title: "Diagnosing a model",
      points: 5,
      prompt:
        "A gradient-boosted model reaches 99% training accuracy but 71% validation accuracy. Which change is most likely to help?",
      options: [
        "Add more trees and increase the maximum depth.",
        "Reduce model complexity or add regularization (shallower trees, fewer rounds with early stopping), or get more training data.",
        "Evaluate on the training set instead.",
        "Remove the validation set and train on everything.",
      ],
      correct: [1],
      explanation: "The large train/validation gap signals overfitting (high variance).",
    },
  ],
  "ds-mcq-dice": [
    {
      id: "ds-mcq-two-children",
      type: "mcq",
      title: "Probability: conditional information",
      points: 5,
      prompt:
        "A family has two children. Assume each child is equally likely to be a girl or a boy, independently. You're told that **at least one** of them is a girl. What is the probability that **both** are girls?",
      options: ["1/2", "1/3", "1/4", "2/3"],
      correct: [1],
      explanation: "Equally likely cases with at least one girl: GG, GB, BG. Only GG has two girls, so 1/3.",
    },
    {
      id: "ds-mcq-aces",
      type: "mcq",
      title: "Probability: at least one ace",
      points: 5,
      prompt: "You draw 2 cards from a standard 52-card deck without replacement. What is the probability of getting **at least one** ace?",
      options: ["2/13", "33/221", "1/221", "1/13"],
      correct: [1],
      explanation: "1 − P(no aces) = 1 − (48/52)(47/51) = 1 − 188/221 = 33/221 ≈ 14.9%. 2/13 adds the two draws and double-counts.",
    },
  ],

  // ═════════════════════════════ ENGINEER ═════════════════════════════
  "de-mcq-idempotent": [
    {
      id: "de-mcq-at-least-once",
      type: "mcq",
      title: "At-least-once delivery",
      points: 5,
      prompt:
        "A consumer reads purchase events from a queue that guarantees at-least-once delivery and writes them to a warehouse table. How do you prevent purchases from being double-counted?",
      options: [
        "Switch to a queue that never redelivers messages.",
        "Make writes idempotent: give each event a unique id and MERGE/upsert on it (or deduplicate on it downstream).",
        "Process each message twice and divide totals by two.",
        "Commit the queue offset before writing to the warehouse.",
      ],
      correct: [1],
      explanation: "(D) turns duplicates into data loss on failure: at-most-once delivery.",
    },
    {
      id: "de-mcq-backfill",
      type: "mcq",
      title: "Backfilling after a bug",
      points: 5,
      prompt: "A bug corrupted 30 days of a daily aggregate table. After fixing it, what's the safest way to backfill?",
      options: [
        "Append the corrected rows for those 30 days to the table.",
        "Rerun the job for each affected day, overwriting that day's partition, and compare row counts and key metrics with the old values before publishing.",
        "Delete the table and wait 30 days for it to refill.",
        "Edit the wrong values by hand in the warehouse.",
      ],
      correct: [1],
    },
  ],
  "de-mcq-star": [
    {
      id: "de-mcq-grain",
      type: "mcq",
      title: "Designing a fact table",
      points: 5,
      prompt: "You're designing a new fact table for event ticket sales. What should you decide first?",
      options: [
        "Which BI tool will read it.",
        "The grain: exactly what one row represents (e.g. one ticket sold, or one order).",
        "The color scheme of the dashboards that use it.",
        "How many indexes to create.",
      ],
      correct: [1],
      explanation: "Measures, dimensions and keys all follow from the grain.",
    },
    {
      id: "de-mcq-denormalize",
      type: "mcq",
      title: "Why star schemas?",
      points: 5,
      prompt: "Why do analytics warehouses often use denormalized star schemas instead of fully normalized (3NF) models?",
      options: [
        "Denormalized tables use less storage.",
        "Fewer joins make analytical queries simpler and usually faster, and storage is cheap compared with query time and analyst time.",
        "3NF can't represent many-to-many relationships.",
        "Star schemas prevent all data-quality problems.",
      ],
      correct: [1],
    },
  ],
  "de-mcq-scd": [
    {
      id: "de-mcq-late-data",
      type: "mcq",
      title: "Late-arriving data",
      points: 5,
      prompt:
        "Mobile events can arrive up to 3 days late. A job computes daily totals for 'yesterday' at 1am, keyed by event date. What's the best approach?",
      options: [
        "Ignore late events. They're a small fraction.",
        "On each run, recompute the last few days' partitions (a lookback window of at least 3 days) so late events are included.",
        "Key the totals by arrival date instead, and label them as event dates.",
        "Delay every dashboard by 3 days.",
      ],
      correct: [1],
    },
    {
      id: "de-mcq-partitioning",
      type: "mcq",
      title: "Storing a large table",
      points: 5,
      prompt: "A 2-billion-row events table is almost always queried for a specific date range. How should you store it to keep those queries fast and cheap?",
      options: [
        "Partition (or cluster) it by event date, so queries only scan the relevant partitions.",
        "Partition it by user_id.",
        "Store everything in a single file.",
        "Add a separate index on every column.",
      ],
      correct: [0],
    },
  ],
  "de-sql-dedupe": [
    {
      id: "de-sql-status-log",
      type: "sql",
      title: "Current state from a change log",
      points: 20,
      prompt: `\`order_status_log\` records every status change for every order. Write one SQLite query that returns **one row per order** with its **current** state:

| column | meaning |
|---|---|
| \`order_id\` | the order |
| \`current_status\` | status from the latest change (latest \`changed_at\`; if two changes share a timestamp, the higher \`seq\` wins) |
| \`last_changed_at\` | timestamp of that latest change |
| \`n_changes\` | total number of log rows for the order |

**Exclude test orders entirely**: any order with at least one row where \`status = 'test'\`. Sort by \`order_id\`.`,
      schemaDescription: `order_status_log(order_id INTEGER, status TEXT, changed_at TEXT 'YYYY-MM-DD HH:MM', seq INTEGER)`,
      setupSql: `CREATE TABLE order_status_log (order_id INTEGER, status TEXT, changed_at TEXT, seq INTEGER);
INSERT INTO order_status_log VALUES
 (1,'placed','2025-05-01 10:00',1),(1,'shipped','2025-05-02 09:00',2),(1,'delivered','2025-05-04 15:00',3),
 (2,'placed','2025-05-01 11:00',1),(2,'cancelled','2025-05-01 11:30',2),
 (3,'placed','2025-05-02 08:00',1),(3,'test','2025-05-02 08:01',2),
 (4,'placed','2025-05-03 12:00',1),(4,'shipped','2025-05-03 18:00',2),(4,'returned','2025-05-03 18:00',3),
 (5,'placed','2025-05-04 09:00',1);`,
      starter: `SELECT * FROM order_status_log ORDER BY order_id, seq;
`,
      rubric: [
        { criterion: "ROW_NUMBER() (or equivalent) partitioned by order_id, ordered by changed_at DESC", points: 7 },
        { criterion: "Tie-break on seq DESC (order 4 → 'returned')", points: 4 },
        { criterion: "Test orders excluded entirely, not just their test rows (order 3 gone)", points: 3 },
        { criterion: "n_changes counts all rows per order; correct columns and ordering", points: 3 },
        { criterion: "Readable query", points: 3 },
      ],
      reference: `Expected output (4 rows):
1 | delivered | 2025-05-04 15:00 | 3
2 | cancelled | 2025-05-01 11:30 | 2
4 | returned  | 2025-05-03 18:00 | 3
5 | placed    | 2025-05-04 09:00 | 1

Reference solution:
WITH ranked AS (
  SELECT *,
         ROW_NUMBER() OVER (PARTITION BY order_id ORDER BY changed_at DESC, seq DESC) AS rn,
         COUNT(*) OVER (PARTITION BY order_id) AS n_changes
  FROM order_status_log
  WHERE order_id NOT IN (SELECT order_id FROM order_status_log WHERE status = 'test')
)
SELECT order_id, status AS current_status, changed_at AS last_changed_at, n_changes
FROM ranked WHERE rn = 1
ORDER BY order_id;

Common mistake: WHERE status <> 'test' keeps order 3 with status 'placed'.`,
    },
  ],
};
