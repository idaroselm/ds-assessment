import type { Candidate, CandidateStatus } from "./types";

/** Seconds of slack after the deadline so a final autosave in flight still lands. */
export const GRACE_MS = 60_000;

/** When the candidate's attempt ends: the earlier of (start + time limit) and link expiry. */
export function deadline(c: Candidate): Date | null {
  if (!c.started_at) return null;
  const byLimit = new Date(c.started_at).getTime() + c.time_limit_minutes * 60_000;
  return new Date(Math.min(byLimit, new Date(c.expires_at).getTime()));
}

export function status(c: Candidate, now = Date.now()): CandidateStatus {
  if (c.submitted_at) return "submitted";
  if (!c.started_at) return now > new Date(c.expires_at).getTime() ? "expired" : "not_started";
  // Started but time ran out without an explicit submit: treat as submitted (auto).
  return now > deadline(c)!.getTime() ? "submitted" : "in_progress";
}

export const STATUS_LABEL: Record<CandidateStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  submitted: "Submitted",
  expired: "Link expired",
};
