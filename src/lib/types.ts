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

/** Open-ended written answer (e.g. product sense), scored by evaluators against the rubric. */
export type WrittenQuestion = Base & {
  type: "written";
  /** Suggested length shown under the box, e.g. "150–300 words". */
  lengthHint: string;
  rubric: RubricItem[];
};

export type Question = McqQuestion | PythonQuestion | SqlQuestion | DatasetQuestion | WrittenQuestion;

/** A position in the test with interchangeable versions; each candidate gets one, drawn at random. */
export type Slot = { slot: string; variants: Question[] };

/** A position in the test: either a fixed question or a randomized slot. */
export type Entry = Question | Slot;

export type Track = {
  id: string;
  name: string;
  /** One-line description shown on the role picker. */
  summary: string;
  questions: Entry[];
};

export type Assessment = {
  title: string;
  description: string;
  defaultTimeLimitMinutes: number;
  instructions: string[];
  /** Rules shown in a highlighted box on the welcome page, above the instructions. */
  rules: string[];
  /** Questions every candidate answers, before their role track. */
  core: Entry[];
  tracks: Track[];
};

/** Question as sent to the candidate's browser: no answer keys or rubrics. */
export type PublicQuestion =
  | (Omit<McqQuestion, "correct" | "explanation" | "reference"> & {
      multiple: boolean;
      /** Display order of the options, as original option indexes (shuffled per candidate). */
      order: number[];
    })
  | Omit<PythonQuestion, "rubric" | "reference">
  | Omit<SqlQuestion, "rubric" | "reference">
  | Omit<DatasetQuestion, "rubric" | "reference">
  | Omit<WrittenQuestion, "rubric" | "reference">;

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
  meta: {
    role?: string;
    /** The exact questions drawn for this candidate, in order (set when they start). */
    questionIds?: string[];
    /** Per-candidate option order for each drawn multiple-choice question: original option indexes in display order. */
    optionOrders?: Record<string, number[]>;
    /** Seed for this candidate's own version of the case dataset (see lib/dataset.ts). */
    datasetSeed?: number;
    tabSwitches?: number;
    /** Time on each question and copy/paste counts, keyed by question id. */
    activity?: Record<string, QuestionActivity>; autoSubmitted?: boolean; lastSavedAt?: string };
  scores: Record<string, QuestionScore>;
  overall_feedback: string | null;
  scored_by: string | null;
  scored_at: string | null;
};

/** Per-question activity recorded in the candidate's browser: a signal for evaluators, not proof. */
export type QuestionActivity = { ms: number; pastes: number; pastedChars: number; copies: number };

export type CandidateStatus = "not_started" | "in_progress" | "submitted" | "expired";
