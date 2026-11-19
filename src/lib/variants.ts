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
        "95% of individual users have sessions lasting between 12.1 and 14.3 minutes.",
        "There is a 95% probability that the true mean lies inside this particular interval.",
        "Intervals built this way would contain the true mean in 95% of repeated samples.",
        "If we resampled, the sample mean would land between 12.1 and 14.3 minutes 95% of the time.",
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
        "The two flows perform the same, since the test found no significant difference.",
        "The new flow is slightly worse, because the p-value is well above the 0.05 threshold.",
        "Inconclusive: a test this small may simply have missed a real difference.",
        "Keep the test running and stop the moment the p-value dips below 0.05.",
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
        "The conclusion holds: the data shows directly that time spent with tutors lowers GPA.",
        "Struggling students are more likely to seek tutoring, so the groups differed from the start.",
        "GPA is an ordinal measure, so averaging it across students produces meaningless comparisons.",
        "The tutored group may be too small for a difference in average GPA to be trusted.",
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
        "Five years is too short a window to judge whether a student club will last long term.",
        "Clubs that folded aren't in the data, and many of them may also have met every week.",
        "Meeting frequency is categorical, so it can't be compared statistically across clubs.",
        "The conclusion is sound, because a trait most surviving clubs share likely helps them last.",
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
        "Treat it as a confirmed win, since p = 0.03 clears the usual 0.05 threshold.",
        "Treat it as exploratory: with 20 metrics, about one false positive is expected by chance.",
        "Remove the 19 flat metrics from the report so the significant result stands out clearly.",
        "Lower the threshold to 0.01 for that one metric, then re-check it after the fact.",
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
        "Report the result; group sizes in an A/B test rarely come out exactly equal anyway.",
        "Investigate the uneven split first, since it points to a bug in assignment or logging.",
        "Randomly drop 1,000 control users so the groups match, then re-run the same analysis.",
        "Extend the test until both groups reach the same size, then read the final result.",
      ],
      correct: [1],
      explanation: "A 10,000 / 9,000 split is extremely unlikely by chance under 50/50; results can't be trusted until it's explained.",
    },
    {
      id: "da-mcq-sound-test",
      type: "mcq",
      title: "A well-run test",
      points: 5,
      prompt:
        "A team pre-registered one primary metric, fixed the sample size at 20,000 users per group in advance, and looked at the results once, at the end: a 2-point lift with p = 0.01. A teammate says the result can't be trusted. What's the best response?",
      options: [
        "Nothing is wrong: one pre-set metric, a fixed sample, and a single look at the end.",
        "Re-run it, since results with p below 0.05 usually fail to replicate on a second try.",
        "Keep it running for a few more weeks until the p-value drops below 0.001, to be safe.",
        "Discount it, because a 2-point lift is too small to matter for a real product.",
      ],
      correct: [0],
      explanation: "This design avoids peeking and multiple comparisons. Replicating is still good practice, but nothing here is flawed.",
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
        "Churn fell by 2%, the difference between the two monthly rates.",
        "Churn fell by 20 percentage points, from 10 down to 8.",
        "Churn fell 2 percentage points, a 20% relative drop.",
        "Churn fell by 8%, since 8% is the new monthly rate.",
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
        "Pottery night converts best, so it should probably get more of the event budget.",
        "A 100% rate from a handful of RSVPs is unreliable; show counts or intervals.",
        "Conversion rates aren't comparable across event types with different audiences.",
        "The career fair's 64% must be miscounted, since popular events rarely convert that low.",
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
        "A pie chart with 12 slices, one per club, labeled with each club's percentage.",
        "A horizontal bar chart of each club's share, sorted from largest to smallest.",
        "A line chart with the 12 clubs along the x-axis and budget share on the y-axis.",
        "A 3D donut chart, so the twelve clubs fit in one compact, eye-catching graphic.",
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
        "Zooming the axis in is good practice, because it makes small changes visible.",
        "Bars should start at zero, so a truncated axis exaggerates the differences.",
        "Monthly sign-up counts are better drawn as a line chart than as bars.",
        "The y-axis should be logarithmic, since sign-up counts grow multiplicatively.",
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
        "Random 5-fold cross-validation over the 36 months, averaging the fold scores.",
        "Train on earlier months and validate on later ones (a time-based split).",
        "Validate on the same months used for training, so no data is wasted.",
        "Shuffle the months, then hold out the last 20% of the shuffled rows as a test set.",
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
        "Support tickets are a well-known churn signal, so a strong AUC is expected here.",
        "Leakage: those ticket counts aren't known yet at signup, when predictions are made.",
        "An AUC of 0.97 is too high to have been computed correctly on real data.",
        "The ticket counts are skewed, so they need a log transform before modeling.",
      ],
      correct: [1],
    },
    {
      id: "ds-mcq-no-leak",
      type: "mcq",
      title: "Spotting (no) leakage",
      points: 5,
      prompt:
        "A teammate splits the data into train and test, fits a StandardScaler on the training set, and uses that same fitted scaler to transform the test set before evaluating. Is there data leakage?",
      options: [
        "No issue: fitting the scaler on training data and reusing it on the test set leaks nothing.",
        "Yes: the test set should get its own scaler, fit on the test data, before evaluating.",
        "Yes: scaling before the split would be safer, since both sets would then share a scaler.",
        "Yes: scaling of this kind leaks information, so the features should stay unscaled.",
      ],
      correct: [0],
      explanation: "That's the correct procedure. Fitting a separate scaler on the test set (B) or scaling before the split (C) are the actual mistakes.",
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
      options: ["Precision", "Recall", "Accuracy", "Specificity"],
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
        "The ROC-AUC was probably computed incorrectly, since 0.95 rarely produces bad alerts.",
        "With 0.1% positives, high ROC-AUC can coexist with low precision; check the PR curve.",
        "The model is overfitting, since a ROC-AUC above 0.9 always signals overfitting.",
        "The team should switch to accuracy, which already corrects for class imbalance.",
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
        "Coefficients grow larger, bias decreases, and variance increases.",
        "Coefficients shrink toward zero; bias rises, variance falls.",
        "Coefficients become exactly zero, so the weakest features drop out.",
        "The fitted model stays the same; the training time increases.",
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
        "Add more trees and increase the maximum depth so the model captures more signal.",
        "Simplify or regularize: shallower trees, early stopping, or more data.",
        "Evaluate on the training set instead, since that's where the model performs best.",
        "Drop the validation set and retrain on the full data to close the gap.",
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
        "Switch to a message queue that guarantees it never redelivers a message.",
        "Make writes idempotent: upsert on the event's unique id, or dedupe on it.",
        "Process each message twice and divide the resulting totals by two.",
        "Commit the queue offset before writing to the warehouse, so retries skip it.",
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
        "Append corrected rows for those 30 days and let downstream queries pick the latest.",
        "Rerun each affected day, overwrite its partition, and compare totals before publishing.",
        "Delete the whole table and let the daily job refill it over the next 30 days.",
        "Fix the wrong values by hand in the warehouse with UPDATE statements.",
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
        "Which BI tool will read the table, so the columns match its expectations.",
        "The grain: exactly what one row represents, e.g. one ticket sold.",
        "The color scheme and layout of the dashboards that will use the table.",
        "How many indexes to create, so queries on the table are fast from day one.",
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
        "Denormalized tables take less storage, because each value is stored once.",
        "Fewer joins make analytical queries simpler to write and faster to run.",
        "Fully normalized models represent many-to-many relationships poorly.",
        "Star schemas prevent data-quality problems, so they need less validation.",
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
        "Skip late events, since they're a small fraction and the totals are close enough.",
        "On each run, recompute the last few days' partitions to catch late events.",
        "Key the totals by arrival date instead, but keep labeling the column as event date.",
        "Delay the dashboards by three days so late events have time to arrive.",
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
        "Partition or cluster it by event date, so queries scan only relevant data.",
        "Partition it by user_id, so each user's events are stored together on disk.",
        "Store the table in one large file, so the engine avoids opening many files.",
        "Add a separate index on every column, so any filter can use an index.",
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
