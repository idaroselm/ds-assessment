import { isAdmin } from "@/lib/auth";
import { db } from "@/lib/store";
import { ASSESSMENT } from "@/lib/assessment";
import { status } from "@/lib/timing";
import { totals } from "@/lib/scoring";

export const dynamic = "force-dynamic";

function csvCell(v: unknown) {
  const s = v === null || v === undefined ? "" : String(v);
  // Quote, and neutralize spreadsheet formula injection from candidate-supplied text.
  const safe = /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET() {
  if (!(await isAdmin())) return new Response("Unauthorized", { status: 401 });
  const rows = await db().list();
  const qs = ASSESSMENT.questions;
  const header = [
    "name", "email", "status", "started_at", "submitted_at", "auto_submitted", "tab_switches",
    "total", "max", ...qs.map((q) => `${q.id}_score`), ...qs.map((q) => `${q.id}_feedback`),
    "overall_feedback", "scored_by", "scored_at",
  ];
  const lines = rows.map((c) => {
    const t = totals(ASSESSMENT, c);
    return [
      c.name, c.email, status(c), c.started_at, c.submitted_at, c.meta.autoSubmitted ?? false, c.meta.tabSwitches ?? 0,
      t.total, t.max, ...qs.map((q) => c.scores[q.id]?.score ?? ""), ...qs.map((q) => c.scores[q.id]?.comment ?? ""),
      c.overall_feedback, c.scored_by, c.scored_at,
    ].map(csvCell).join(",");
  });
  const body = [header.map(csvCell).join(","), ...lines].join("\n");
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="assessment-results-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
