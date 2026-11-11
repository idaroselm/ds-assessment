"use client";
import { useState } from "react";
import { runPython, runSql, stopPython, type RunResult } from "./runners";

type Props = {
  language: "python" | "sql";
  value: string;
  onChange?: (v: string) => void;
  onOutput?: (out: string) => void;
  readOnly?: boolean;
  initialOutput?: string;
  files?: { name: string; url: string }[];
  setupSql?: string;
  tests?: string;
  /** Evaluator mode: extra code appended to the candidate's code (e.g. hidden tests). */
  allowExtra?: boolean;
  rows?: number;
};

export function CodeCell(p: Props) {
  const [result, setResult] = useState<RunResult | null>(
    p.initialOutput ? { ok: true, output: p.initialOutput } : null,
  );
  const [running, setRunning] = useState(false);
  const [extra, setExtra] = useState("");

  async function run(withTests = false) {
    setRunning(true);
    setResult({ ok: true, output: p.language === "python" ? "Running… (the first run loads Python, which can take ~10s)" : "Running…" });
    let code = p.value;
    if (withTests && p.tests) code += "\n\n# ── visible tests ──\n" + p.tests;
    if (p.allowExtra && extra.trim()) code += "\n\n" + extra;
    const r = p.language === "python" ? await runPython(code, p.files) : await runSql(p.setupSql ?? "", code);
    setResult(r);
    setRunning(false);
    p.onOutput?.(r.output.slice(0, 20_000));
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    const ta = e.currentTarget;
    if (e.key === "Tab" && !p.readOnly) {
      e.preventDefault();
      const { selectionStart: s, selectionEnd: end, value } = ta;
      const next = value.slice(0, s) + "    " + value.slice(end);
      p.onChange?.(next);
      requestAnimationFrame(() => ta.setSelectionRange(s + 4, s + 4));
    } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      run();
    }
  }

  return (
    <div className="codecell">
      <div className="codecell-bar">
        <span className="lang">{p.language === "python" ? "Python" : "SQLite"}</span>
        <span className="hint">⌘/Ctrl + Enter to run</span>
        <span className="spacer" />
        {p.tests && (
          <button type="button" className="btn secondary small" disabled={running} onClick={() => run(true)}>
            Run tests
          </button>
        )}
        {running && p.language === "python" ? (
          <button type="button" className="btn secondary small" onClick={stopPython}>
            Stop
          </button>
        ) : (
          <button type="button" className="btn small" disabled={running} onClick={() => run(false)}>
            {running ? "Running…" : "Run"}
          </button>
        )}
      </div>
      <textarea
        className="code"
        spellCheck={false}
        value={p.value}
        readOnly={p.readOnly}
        rows={p.rows ?? Math.min(28, Math.max(10, p.value.split("\n").length + 2))}
        onChange={(e) => p.onChange?.(e.target.value)}
        onKeyDown={onKeyDown}
        aria-label={`${p.language} code`}
      />
      {p.allowExtra && (
        <details className="extra">
          <summary>Evaluator: append extra code (e.g. hidden tests) to this run</summary>
          <textarea className="code" rows={6} value={extra} onChange={(e) => setExtra(e.target.value)} spellCheck={false} />
        </details>
      )}
      {result && <pre className={`output ${result.ok ? "" : "error"}`}>{result.output || "(no output)"}</pre>}
    </div>
  );
}
