export type RubricItem = { criterion: string; points: number };

type Base = {
  id: string;
  title: string;
  /** Markdown-lite: **bold**, `code`, lists, simple tables. */
  prompt: string;
  points: number;
  /** Evaluator-only notes: reference solution, hidden tests, planted issues. */
  reference?: string;
};

export type McqQuestion = Base & {
  type: "mcq";
  options: string[];
  /** Index(es) of the correct option. More than one => "select all that apply". */
  correct: number[];
  explanation?: string;
};

export type PythonQuestion = Base & {
  type: "python";
  starter: string;
  /** Visible tests the candidate can run against their code. */
  tests?: string;
  rubric: RubricItem[];
};

export type SqlQuestion = Base & {
  type: "sql";
  /** SQL executed before the candidate's query to create/seed tables. */
  setupSql: string;
  schemaDescription: string;
  starter: string;
  rubric: RubricItem[];
};

export type DatasetQuestion = Base & {
  type: "dataset";
  datasetUrl: string;
  datasetFilename: string;
  starter: string;
  writeupPrompt: string;
  rubric: RubricItem[];
};

export type Question = McqQuestion | PythonQuestion | SqlQuestion | DatasetQuestion;

export type Track = {
  id: string;
  name: string;
  /** One-line description shown on the role picker. */
  summary: string;
  questions: Question[];
};

export type Assessment = {
  title: string;
  description: string;
  defaultTimeLimitMinutes: number;
  instructions: string[];
  /** Questions every candidate answers, before their role track. */
  core: Question[];
  tracks: Track[];
};

/** Question as sent to the candidate's browser: no answer keys or rubrics. */
export type PublicQuestion =
  | (Omit<McqQuestion, "correct" | "explanation" | "reference"> & { multiple: boolean })
  | Omit<PythonQuestion, "rubric" | "reference">
  | Omit<SqlQuestion, "rubric" | "reference">
  | Omit<DatasetQuestion, "rubric" | "reference">;

export type Answer = {
  choice?: number[];
  code?: string;
  writeup?: string;
  lastOutput?: string;
};

export type Answers = Record<string, Answer>;

export type QuestionScore = { score: number | null; comment: string; auto?: boolean };

export type Candidate = {
  id: string;
  token: string;
  name: string;
  email: string | null;
  time_limit_minutes: number;
  expires_at: string;
  created_at: string;
  started_at: string | null;
  submitted_at: string | null;
  answers: Answers;
  meta: { role?: string; tabSwitches?: number; autoSubmitted?: boolean; lastSavedAt?: string };
  scores: Record<string, QuestionScore>;
  overall_feedback: string | null;
  scored_by: string | null;
  scored_at: string | null;
};

export type CandidateStatus = "not_started" | "in_progress" | "submitted" | "expired";
