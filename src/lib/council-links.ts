/**
 * Which council interview-bank questions (src/data/council-bank.json) each test question covers.
 * Keys are test question ids; values are council question ids. Used by the evaluator Question bank page.
 * Council ids come from the question text (see scripts/import_council_bank.py), so if a question is reworded
 * in the sheet and re-imported, update its id here.
 */
export const COUNCIL_LINKS: Record<string, string[]> = {
  "mcq-pvalue": ["cb-f1375d36", "cb-07b39f0d"],
  "mcq-ci": ["cb-f1375d36"],
  "mcq-power": ["cb-8baf82f8", "cb-07b39f0d"],
  "da-mcq-many-metrics": ["cb-8baf82f8"],
  "da-mcq-peeking": ["cb-8baf82f8"],
  "mcq-confounding": ["cb-1bb34e2c"],
  "mcq-survivorship": ["cb-1bb34e2c"],
  "mcq-aggregation": ["cb-1bb34e2c"],
  "mcq-having": ["cb-79c583a9"],
  "mcq-leftjoin": ["cb-79c583a9"],
  "mcq-knn": ["cb-a7a2e363", "cb-598e0f97"],
  "ds-mcq-ridge": ["cb-a7a2e363", "cb-598e0f97"],
  "ds-mcq-overfit": ["cb-5518b815"],
  "py-metrics": ["cb-a403ce6b", "cb-de21c71b"],
  "ds-mcq-recall": ["cb-de21c71b"],
  "ds-mcq-roc-vs-pr": ["cb-de21c71b"],
  "mcq-imbalance": ["cb-a403ce6b"],
  "ds-mcq-time-split": ["cb-1537d828", "cb-33a54e98"],
  "mcq-leakage": ["cb-1537d828"],
  "de-mcq-star": ["cb-79d1ed7c", "cb-53abe412"],
  "de-mcq-denormalize": ["cb-f88a920f", "cb-53abe412"],
  "de-mcq-grain": ["cb-53abe412"],
  "case-churn": ["cb-ca20d06e", "cb-b93fd1af", "cb-3ab165b4", "cb-903b17a3"],
  "da-case-briefing": ["cb-49aebd9d", "cb-b93fd1af", "cb-903b17a3"],
  "de-case-pipeline": ["cb-ca20d06e", "cb-416d8a44", "cb-b93fd1af", "cb-903b17a3"],
  "da-mcq-many-parts": ["cb-4dd63aec"],
  "da-mcq-chart": ["cb-4dd63aec"],
  "da-mcq-truncated-axis": ["cb-4dd63aec"],
  "mcq-normal": ["cb-2e397049"],
  "py-mcq-tuple": ["cb-cd963624"],
  "py-mcq-dataframe": ["cb-3e62e6af"],
  "py-mcq-git-revert": ["cb-3b4df4d4"],
  "da-mcq-analytics-type": ["cb-9fc544e8"],
  "da-mcq-bivariate": ["cb-92284e24"],
  "da-written-estimation": ["cb-ac38be0f"],
  "da-written-data-revenue": ["cb-acfa548b"],
  "ds-mcq-knn-impute": ["cb-ec756e2c"],
  "ds-mcq-rmse": ["cb-a0a2b9d1"],
  "ds-mcq-ensemble": ["cb-b8f62eea"],
  "ds-mcq-supervised": ["cb-5142c40a"],
  "ds-mcq-kmeans-scale": ["cb-868d32f4"],
  "ds-mcq-elbow": ["cb-2a77def9"],
  "ds-mcq-pca": ["cb-cc1cb53a"],
  "ds-mcq-logreg": ["cb-59336f2e"],
  "ds-mcq-deep-learning": ["cb-403df743"],
  "de-mcq-shuffle": ["cb-7621312e"],
  "de-mcq-big-data-sizing": ["cb-7d6f8f37"],
};

/** Council questions that are about personal experience, so they belong in a live interview, not the test. */
export const EXPERIENCE_ONLY: string[] = [
  "cb-0c2c6b6d", // Which are the technical tools that you have used for analysis and pres
  "cb-774c09a0", // What's the programming languague that you feel most comfortable using 
  "cb-722ff221", // Name some libraries you have worked with (python or R) and how they we
];
