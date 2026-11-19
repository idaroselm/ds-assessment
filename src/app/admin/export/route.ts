import { isAdmin } from "@/lib/auth";
import { db } from "@/lib/store";
import { ASSESSMENT, entriesFor, questionsForCandidate, roleLabel } from "@/lib/assessment";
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
  // Questions are drawn per candidate, so columns are by position (q1 = first question they saw),
  // with the id of the version they got. Use the role column to read positions consistently.
  const nPositions = Math.max(0, ...ASSESSMENT.tracks.map((t) => entriesFor(t.id).length));
  const pos = Array.from({ length: nPositions }, (_, i) => i + 1);
  const header = [
    "name", "email", "role", "status", "started_at", "submitted_at", "auto_submitted", "tab_switches",
    "total_pastes", "total_pasted_chars", "total_copies",
    "total", "max", ...pos.flatMap((i) => [`q${i}_id`, `q${i}_score`, `q${i}_feedback`, `q${i}_seconds`, `q${i}_pasted_chars`]),
    "overall_feedback", "scored_by", "scored_at",
  ];
  const lines = rows.map((c) => {
    const qs = questionsForCandidate(c);
    const t = totals(qs, c);
    return [
      c.name, c.email, c.started_at || c.meta.role ? roleLabel(c.meta.role, !!c.started_at) : "", status(c),
      c.started_at, c.submitted_at, c.meta.autoSubmitted ?? false, c.meta.tabSwitches ?? 0,
      ...(["pastes", "pastedChars", "copies"] as const).map((k) => Object.values(c.meta.activity ?? {}).reduce((s, a) => s + a[k], 0)),
      t.total, t.max,
      ...pos.flatMap((i) => {
        const q = c.started_at ? qs[i - 1] : undefined;
        const a = q ? c.meta.activity?.[q.id] : undefined;
        return q
          ? [q.id, c.scores[q.id]?.score ?? "", c.scores[q.id]?.comment ?? "", a ? Math.round(a.ms / 1000) : "", a?.pastedChars ?? ""]
          : ["", "", "", "", ""];
      }),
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
