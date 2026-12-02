import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { LocalTime } from "@/components/LocalTime";
import { db } from "@/lib/store";
import { ASSESSMENT, questionsForCandidate, roleLabel } from "@/lib/assessment";
import { status, STATUS_LABEL } from "@/lib/timing";
import { totals } from "@/lib/scoring";
import { baseUrl } from "@/lib/baseUrl";
import { CreateCandidateForm } from "@/components/CreateCandidateForm";
import { CopyButton } from "@/components/CopyButton";
import { logout, revokeLink } from "./actions";
import { securityWarnings } from "@/lib/lockout";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  await requireAdmin();
  const [rows, base, warnings] = await Promise.all([db().list(), baseUrl(), securityWarnings()]);
  const counts = { not_started: 0, in_progress: 0, submitted: 0, expired: 0 };
  rows.forEach((c) => counts[status(c)]++);
  const toScore = rows.filter((c) => status(c) === "submitted" && !c.scored_at).length;
  const byRole = ASSESSMENT.tracks.map((t) => ({ name: t.name, n: rows.filter((c) => c.meta.role === t.id).length }));

  return (
    <main className="wide">
      <header className="admin-top">
        <div>
          <p className="eyebrow">Evaluator dashboard</p>
          <h1>{ASSESSMENT.title}</h1>
        </div>
        <div className="row">
          <Link className="btn secondary small" href="/admin/bank">Question bank</Link>
          <a className="btn secondary small" href="/admin/export">Export CSV</a>
          <form action={logout}><button className="btn secondary small">Sign out</button></form>
        </div>
      </header>

      {warnings.map((w) => (
        <p key={w} className="notice">{w}</p>
      ))}

      <div className="stats">
        <div><strong>{rows.length}</strong><span>candidates</span></div>
        <div><strong>{counts.in_progress}</strong><span>in progress</span></div>
        <div><strong>{counts.submitted}</strong><span>submitted</span></div>
        <div><strong>{toScore}</strong><span>awaiting scoring</span></div>
      </div>

      <p className="muted small">By role: {byRole.map((r) => `${r.name} ${r.n}`).join(" · ")}</p>

      <CreateCandidateForm baseUrl={base} defaultMinutes={ASSESSMENT.defaultTimeLimitMinutes} />

      <section className="card">
        <h2>Candidates</h2>
        {rows.length === 0 ? (
          <p className="muted">No candidates yet. Create a link above.</p>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr><th>Candidate</th><th>Role</th><th>Status</th><th>Started</th><th>Submitted</th><th>Score</th><th>Tab switches</th><th /></tr>
              </thead>
              <tbody>
                {rows.map((c) => {
                  const s = status(c);
                  const t = totals(questionsForCandidate(c), c);
                  return (
                    <tr key={c.id}>
                      <td>
                        <Link href={`/admin/c/${c.id}`}><strong>{c.name}</strong></Link>
                        <div className="muted small">{c.email ?? ""}</div>
                      </td>
                      <td className={c.meta.role ? "" : "muted"}>{roleLabel(c.meta.role, !!c.started_at)}</td>
                      <td><span className={`pill ${s}`}>{STATUS_LABEL[s]}</span>{c.scored_at && <span className="pill scored">Scored</span>}</td>
                      <td><LocalTime iso={c.started_at} /></td>
                      <td><LocalTime iso={c.submitted_at} />{c.meta.autoSubmitted ? <div className="muted small">auto (time up)</div> : null}</td>
                      <td>{s === "submitted" ? <>{t.total}/{t.max}{!t.complete && <div className="muted small">partial</div>}</> : "—"}</td>
                      <td>{c.meta.tabSwitches ?? 0}</td>
                      <td className="actions">
                        {s === "not_started" && <CopyButton text={`${base}/t/${c.token}`} />}
                        {s === "not_started" && (
                          <form action={revokeLink.bind(null, c.id)}><button className="btn ghost small">Revoke</button></form>
                        )}
                        {s === "submitted" && <Link className="btn small" href={`/admin/c/${c.id}`}>{c.scored_at ? "View" : "Score"}</Link>}
                        {s === "submitted" && c.scored_at && <Link className="btn secondary small" href={`/admin/c/${c.id}/report`}>Report</Link>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
