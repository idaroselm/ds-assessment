"use client";
import Link from "next/link";
import { useState } from "react";

/** Copy the report as formatted HTML (keeps tables and colors when pasted into Gmail or Outlook), print it, or open an email draft. */
export function ReportToolbar({ email, subject, keyHref, promptsHref, activityHref, showKey, showPrompts, showActivity }: {
  email: string | null; subject: string; keyHref: string; promptsHref: string; activityHref: string; showKey: boolean; showPrompts: boolean; showActivity: boolean;
}) {
  const [msg, setMsg] = useState<string | null>(null);

  const copy = async () => {
    const el = document.getElementById("report");
    if (!el) return;
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/html": new Blob([el.outerHTML], { type: "text/html" }),
          "text/plain": new Blob([el.innerText], { type: "text/plain" }),
        }),
      ]);
    } catch {
      // Older browsers: select the report and use the legacy copy command.
      const range = document.createRange();
      range.selectNode(el);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
      document.execCommand("copy");
      sel?.removeAllRanges();
    }
    setMsg("Copied. Paste it into the body of your email.");
    setTimeout(() => setMsg(null), 5000);
  };

  return (
    <div className="card report-toolbar">
      <div className="row">
        <button className="btn" onClick={copy}>Copy for email</button>
        {email && (
          <a className="btn secondary" href={`mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}`}>
            Open email draft
          </a>
        )}
        <button className="btn secondary" onClick={() => window.print()}>Print / save as PDF</button>
        <span className="spacer" />
        <Link className="btn ghost small" href={keyHref}>{showKey ? "Hide" : "Show"} multiple-choice answer key</Link>
        <Link className="btn ghost small" href={promptsHref}>{showPrompts ? "Hide" : "Show"} question text</Link>
        <Link className="btn ghost small" href={activityHref}>{showActivity ? "Hide" : "Show"} test activity</Link>
      </div>
      <p className="muted small" style={{ margin: "8px 0 0" }}>
        {msg ?? "Copy for email, then open a draft and paste. Rubrics and reference solutions are never included."}
      </p>
    </div>
  );
}
