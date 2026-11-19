import type { Question } from "./types";

/**
 * Applied versions of topics from the MSDS student council's interview question bank
 * ("MSDS SC - Async Tech Interview Question Bank") that the test didn't cover yet.
 * Each one turns a "define X" interview question into a short applied scenario.
 *
 * Same format as variants.ts: keys are the id of the slot's original question in
 * assessment.ts. These are appended after the versions in variants.ts.
 */
export const APPLIED_VARIANTS: Record<string, Question[]> = {
  // ═════════════════════════════ CORE ═════════════════════════════
  // Bank topic: "Explain the term Normal Distribution."
  "mcq-bayes": [
    {
      id: "mcq-normal",
      type: "mcq",
      title: "Probability: the normal distribution",
      points: 5,
      prompt:
        "Scores on a large intro statistics exam are approximately normally distributed, with mean 70 and standard deviation 10. Roughly what share of students score **above 90**?",
      options: ["About 5%", "About 2.5%", "About 10%", "About 0.3%"],
      correct: [1],
      explanation:
        "90 is 2 standard deviations above the mean. About 95% of a normal distribution lies within ±2 SD, leaving about 5% in the two tails, so about 2.5% above (exactly ≈ 2.3%). 5% forgets that only one tail counts.",
    },
  ],
  // Bank topics: "How is a tuple different from a list or dictionary?", "Different ways to create a
  // Pandas dataframe?", "How is it beneficial to make use of version control?"
  "py-mcq-tuple": [
    {
      id: "py-mcq-dataframe",
      type: "mcq",
      title: "Building a DataFrame",
      points: 5,
      prompt:
        "Which of these create a pandas DataFrame with 2 rows and the columns `name` and `year`? Assume `import pandas as pd`. Select all that apply.",
      options: [
        'pd.DataFrame({"name": ["Ana", "Bo"], "year": [1, 2]})',
        'pd.DataFrame([{"name": "Ana", "year": 1}, {"name": "Bo", "year": 2}])',
        'pd.DataFrame([["Ana", 1], ["Bo", 2]], columns=["name", "year"])',
        'pd.DataFrame("name", "year")',
      ],
      correct: [0, 1, 2],
      explanation:
        "A dict of columns, a list of row dicts, and a list of row lists with column names all build the same frame. The last raises a ValueError.",
    },
    {
      id: "py-mcq-git-revert",
      type: "mcq",
      title: "Undoing a bad commit",
      points: 5,
      prompt:
        "You pushed a commit to the team's shared `main` branch that broke the data pipeline, and teammates have already pulled it. What's the safest way to undo it?",
      options: [
        "git reset --hard HEAD~1, then force-push main so the bad commit disappears for everyone.",
        "git revert <commit>, then push: a new commit undoes the change without rewriting history.",
        "Delete the repository on GitHub and push a fresh copy from your laptop without the commit.",
        "Change the files back by hand on your laptop and tell teammates not to pull for now.",
      ],
      correct: [1],
      explanation: "Force-pushing rewritten history breaks everyone who already pulled. Revert keeps history linear and auditable.",
    },
  ],

  // ═════════════════════════════ ANALYST ═════════════════════════════
  // Bank topic: "Explain descriptive, predictive and prescriptive analytics."
  "da-mcq-skew": [
    {
      id: "da-mcq-analytics-type",
      type: "mcq",
      title: "Kinds of analytics questions",
      points: 5,
      prompt: "Which of these requests from the student council is a **prescriptive** analytics question?",
      options: [
        "How many students attended council events last semester, broken down by month?",
        "How many students are likely to attend next month's career fair, given past turnout?",
        "Which day and time should we hold the career fair to maximize attendance?",
        "Why did event attendance drop in October compared with the same month last year?",
      ],
      correct: [2],
      explanation: "Descriptive (A: what happened), predictive (B: what will happen), prescriptive (C: what should we do), diagnostic (D: why).",
    },
  ],
  // Bank topic: "Describe univariate, bivariate and multivariate analysis."
  "da-mcq-chart": [
    {
      id: "da-mcq-bivariate",
      type: "mcq",
      title: "Two numeric variables",
      points: 5,
      prompt:
        "You want to know whether hours spent studying relate to exam scores, for 400 students. Both are numeric. Which analysis and chart fit best?",
      options: [
        "Univariate: a histogram of exam scores, to see how the scores are distributed.",
        "Bivariate: a scatter plot of hours against score, plus the correlation.",
        "A pie chart of exam score bands, split by how many hours each student studied.",
        "Multivariate: a 3D chart combining every numeric column in the dataset at once.",
      ],
      correct: [1],
    },
  ],
  // Bank topics: "Estimate the number of visitors to the Taj Mahal in November 2019" and
  // "How can Big Data analytics help increase revenue at a company?"
  "da-product-metric": [
    {
      id: "da-written-estimation",
      type: "written",
      title: "Business case: an estimation problem",
      points: 10,
      lengthHint: "150–300 words",
      prompt: `Without looking anything up, estimate **how many cups of coffee are sold on a campus of about 13,000 students on a typical weekday during the semester**.

1. Break the problem into parts and **state each assumption** explicitly.
2. Give **one number and a plausible range**.
3. Say which assumption your answer is **most sensitive to**, and how you'd check it with real data.

We grade your reasoning, not how close your number is.`,
      rubric: [
        { criterion: "Clear decomposition (e.g. who buys: students, staff, visitors → share who drink coffee → cups per day → share bought on campus)", points: 4 },
        { criterion: "Assumptions stated explicitly and roughly reasonable", points: 2 },
        { criterion: "Arithmetic consistent; a single estimate plus a range", points: 2 },
        { criterion: "Identifies the most sensitive assumption and a realistic way to validate it (POS data, sampling a café at peak hour)", points: 2 },
      ],
      reference: `Grade the reasoning, not the number. Most sensible answers land between ~3,000 and ~15,000 cups.
Example: 13,000 students + ~7,000 staff on site ≈ 20,000 people; ~40% buy coffee on campus on a given weekday;
~1.3 cups each → ~10,000 cups (range 5,000–15,000). Strong answers flag the "share buying on campus vs.
bringing their own" assumption as the most uncertain and propose checking café transaction counts.
This adapts the bank's Taj Mahal estimation question to a setting candidates can reason about.`,
    },
    {
      id: "da-written-data-revenue",
      type: "written",
      title: "Business case: turning data into revenue",
      points: 10,
      lengthHint: "150–300 words",
      prompt: `The campus bookstore has 5 years of point-of-sale transactions, website clickstream logs, and (anonymized) course enrollment counts. The manager asks how "all this data" could **increase revenue**.

1. Propose **two concrete analyses**. For each, give the business question, the data and method you'd use, and the decision it would change.
2. Explain how you'd **measure the revenue impact** of one of them.
3. Name **one risk or constraint** you'd raise before starting.`,
      rubric: [
        { criterion: "Two concrete, distinct analyses tied to revenue (e.g. forecasting textbook demand from enrollments to cut stockouts and overstock; basket analysis for bundles; web recommendations; markdown timing)", points: 4 },
        { criterion: "Appropriate data and method for each, and the decision it changes", points: 2 },
        { criterion: "Impact measured against a comparison (A/B test, holdout stores or terms, before/after with a control)", points: 2 },
        { criterion: "A real risk or constraint (student privacy/FERPA, data quality and joins across systems, cost vs. benefit)", points: 2 },
      ],
      reference: `Look for specificity: "use data to understand customers" earns little. Good answers connect each analysis to
a lever (inventory, pricing, promotions, site layout) and quantify impact against a counterfactual. Privacy is the
expected risk because enrollment data is student data; aggregate counts are fine, individual-level joins are not.`,
    },
  ],

  // ═════════════════════════════ SCIENTIST ═════════════════════════════
  // Bank topic: "Explain the KNN imputation method."
  "mcq-leakage": [
    {
      id: "ds-mcq-knn-impute",
      type: "mcq",
      title: "Imputation without leakage",
      points: 5,
      prompt: "You use KNN imputation to fill missing values before training a classifier. Which setup leaks information from the test set?",
      options: [
        "Fit the KNN imputer on the full dataset, then split into train and test.",
        "Split first, fit the imputer on the training set only, then use it to transform both sets.",
        "Put the imputer and the classifier in one scikit-learn Pipeline and cross-validate the pipeline.",
        "Drop rows with missing values instead of imputing.",
      ],
      correct: [0],
      explanation: "KNN imputation fills test-set gaps using neighbors, so fitting on all rows lets test rows inform the training data.",
    },
  ],
  // Bank topic: "What is RMSE?"
  "mcq-imbalance": [
    {
      id: "ds-mcq-rmse",
      type: "mcq",
      title: "RMSE vs. MAE",
      points: 5,
      prompt:
        "Two models that predict apartment rents have almost the same MAE (about $120). Model A's RMSE is $310 and Model B's is $150. What does that tell you?",
      options: [
        "Model A is better overall, since a higher RMSE means it fits more of the variation.",
        "Model A makes a few much larger errors, which RMSE penalizes more than MAE.",
        "One metric was computed wrongly, since RMSE and MAE should always be equal.",
        "Model A has lower bias, which shows up as a higher RMSE than MAE.",
      ],
      correct: [1],
    },
  ],
  // Bank topic: "What is ensemble learning?"
  "mcq-knn": [
    {
      id: "ds-mcq-ensemble",
      type: "mcq",
      title: "Why ensembles help",
      points: 5,
      prompt:
        "A single deep decision tree overfits. You replace it with a random forest: 500 deep trees, each trained on a bootstrap sample and a random subset of features. Why does this usually generalize better?",
      options: [
        "Averaging many decorrelated trees cuts variance while bias stays about the same.",
        "Each tree in the forest is much shallower than the original single tree.",
        "It lowers bias, because bootstrapping makes each individual tree grow deeper.",
        "It removes the need for a validation set, because forests can't overfit.",
      ],
      correct: [0],
    },
  ],
  // Bank topics: supervised vs. unsupervised, k-means, choosing k, dimensionality reduction,
  // logistic regression, machine learning vs. deep learning.
  "ds-mcq-supervised": [
    {
      id: "ds-mcq-kmeans-scale",
      type: "mcq",
      title: "k-means and feature scale",
      points: 5,
      prompt:
        "You run k-means on customers using `annual_income` (in dollars, 20,000–200,000) and `visits_per_month` (0–30), **without scaling** the features. What will happen?",
      options: [
        "Clusters will be driven almost entirely by income, the larger-scale feature.",
        "Both features will count equally, since k-means treats every column the same.",
        "k-means rescales each feature automatically before computing the distances.",
        "Clusters will be driven mostly by visits, because visits vary more often.",
      ],
      correct: [0],
      explanation: "Standardize first (e.g. StandardScaler) so each feature contributes comparably to distance.",
    },
    {
      id: "ds-mcq-elbow",
      type: "mcq",
      title: "Choosing k",
      points: 5,
      prompt:
        "You run k-means for k = 1 to 7. The within-cluster sum of squares is 1000, 520, 290, 250, 225, 210, 200. Using the elbow method, which k would you choose?",
      options: ["k = 2", "k = 3", "k = 5", "k = 7"],
      correct: [1],
      explanation: "The drops are 480, 230, 40, 25, 15, 10: big gains up to k = 3, then sharply diminishing returns.",
    },
    {
      id: "ds-mcq-pca",
      type: "mcq",
      title: "Dimensionality reduction",
      points: 5,
      prompt: "You run PCA on 50 standardized features, and the first 5 principal components explain 90% of the variance. Which statement is correct?",
      options: [
        "The 5 components are simply 5 of the original 50 features, chosen for high variance.",
        "You can describe the data with 5 new features, each mixing all 50, and keep 90% of the variance.",
        "The other 45 original features carry no information and can be deleted from the data.",
        "PCA used the target labels to pick the 5 directions most predictive of the outcome.",
      ],
      correct: [1],
    },
    {
      id: "ds-mcq-logreg",
      type: "mcq",
      title: "Reading a logistic regression",
      points: 5,
      prompt:
        "A logistic regression that predicts churn has a coefficient of 0.69 on `support_tickets` (on the log-odds scale), holding the other features fixed. What does it mean?",
      options: [
        "Each extra ticket raises the probability of churn by 69 percentage points.",
        "Each extra ticket roughly doubles the odds of churn (e^0.69 ≈ 2).",
        "Customers with support tickets churn with probability 0.69, holding others fixed.",
        "The coefficient proves that support tickets cause customers to churn.",
      ],
      correct: [1],
      explanation: "Coefficients are additive on log-odds, so they multiply the odds by e^β. They're associations, not causal effects.",
    },
    {
      id: "ds-mcq-deep-learning",
      type: "mcq",
      title: "Deep learning or not?",
      points: 5,
      prompt:
        "You have 5,000 rows of tabular data (20 numeric and categorical columns) and want to predict churn. A teammate wants to start with a deep neural network. What's the most reasonable first approach?",
      options: [
        "Agree: deep networks outperform classical methods on almost every prediction task.",
        "Start with logistic regression or boosted trees, which are strong on small tabular data.",
        "Use a convolutional neural network, since it's the most powerful architecture available.",
        "Collect a million more rows first, because no model can learn reliably from 5,000.",
      ],
      correct: [1],
    },
  ],

  // ═════════════════════════════ ENGINEER ═════════════════════════════
  // Bank topics: "What is Hadoop?" and "What is the difference between data and big data?"
  "de-mcq-scd": [
    {
      id: "de-mcq-shuffle",
      type: "mcq",
      title: "Distributed processing",
      points: 5,
      prompt:
        "In a Spark (or Hadoop MapReduce) job over billions of rows spread across a cluster, which operation forces a **shuffle**, moving data between machines over the network?",
      options: [
        "Filtering rows with a condition.",
        "Selecting a subset of columns.",
        "Grouping by user_id and summing the amount.",
        "Adding a column computed from other columns in the same row.",
      ],
      correct: [2],
      explanation: "All rows with the same key must meet on one machine to be aggregated. The others work row by row where the data already sits.",
    },
    {
      id: "de-mcq-big-data-sizing",
      type: "mcq",
      title: "Do you need big data tools?",
      points: 5,
      prompt: "A team wants to set up a Hadoop/Spark cluster to analyze about 4 GB of CSV logs per month. What's the best advice?",
      options: [
        "A cluster is required for any dataset over 1 GB, so Spark is the right call.",
        "It fits on one machine (pandas, DuckDB or a warehouse); a cluster adds cost.",
        "Use Hadoop, because it's open source and therefore free to run at any scale.",
        "Split the CSV into 1,000 small files so it can be processed as big data.",
      ],
      correct: [1],
    },
  ],
};
