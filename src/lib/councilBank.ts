import "server-only";
import data from "@/data/council-bank.json";

/** One question from the student council's interview question bank (copied from their spreadsheet). */
export type CouncilQuestion = {
  id: string;
  type: string;
  role: "analyst" | "scientist" | "engineer" | "all";
  roleLabel: string;
  year: string;
  question: string;
  expectedAnswer: string;
};

export const COUNCIL_SOURCE: string = data.source;
export const COUNCIL_QUESTIONS = data.questions as CouncilQuestion[];
