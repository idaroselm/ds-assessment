"use client";

export type RunResult = { ok: boolean; output: string };

const PY_TIMEOUT_MS = 120_000;
const SQLJS_BASE = "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/";

// ───────────── Python (Pyodide in a worker) ─────────────
let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, (r: RunResult) => void>();

function getWorker() {
  if (worker) return worker;
  worker = new Worker("/pyodide-worker.js");
  worker.onmessage = (e: MessageEvent<{ id: number } & RunResult>) => {
    pending.get(e.data.id)?.(e.data);
    pending.delete(e.data.id);
  };
  return worker;
}

/** Start downloading Pyodide early so the first Run is faster. */
export function warmPython() {
  if (typeof window !== "undefined") getWorker();
}

export function runPython(code: string, files: { name: string; url: string }[] = []): Promise<RunResult> {
  const w = getWorker();
  const id = ++seq;
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      // Kill the stuck worker; a fresh one is created on the next run.
      w.terminate();
      if (worker === w) worker = null;
      pending.forEach((r) => r({ ok: false, output: "Stopped: the run took longer than 2 minutes (infinite loop?)." }));
      pending.clear();
    }, PY_TIMEOUT_MS);
    pending.set(id, (r) => {
      clearTimeout(timer);
      resolve(r);
    });
    w.postMessage({ id, code, files });
  });
}

// ───────────── SQL (sql.js / SQLite in the browser) ─────────────
type SqlJs = { Database: new () => { run(sql: string): void; exec(sql: string): { columns: string[]; values: unknown[][] }[]; close(): void } };
let sqlPromise: Promise<SqlJs> | null = null;

function loadSql(): Promise<SqlJs> {
  if (sqlPromise) return sqlPromise;
  sqlPromise = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SQLJS_BASE + "sql-wasm.js";
    s.onload = () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).initSqlJs({ locateFile: (f: string) => SQLJS_BASE + f }).then(resolve, reject);
    };
    s.onerror = () => {
      sqlPromise = null;
      reject(new Error("Could not load the SQL engine. Check your connection and try again."));
    };
    document.head.appendChild(s);
  });
  return sqlPromise;
}

function formatTable(columns: string[], values: unknown[][]) {
  const cell = (v: unknown) => (v === null ? "NULL" : String(v));
  const widths = columns.map((c, i) => Math.max(c.length, ...values.map((r) => cell(r[i]).length)));
  const line = (cells: string[]) => cells.map((c, i) => c.padEnd(widths[i])).join(" | ");
  return [line(columns), widths.map((w) => "-".repeat(w)).join("-+-"), ...values.map((r) => line(r.map(cell)))].join("\n")
    + `\n(${values.length} row${values.length === 1 ? "" : "s"})`;
}

export async function runSql(setupSql: string, query: string): Promise<RunResult> {
  try {
    const SQL = await loadSql();
    const db = new SQL.Database(); // fresh database each run
    try {
      db.run(setupSql);
      const results = db.exec(query);
      if (!results.length) return { ok: true, output: "Query ran. No rows returned." };
      const last = results[results.length - 1];
      return { ok: true, output: formatTable(last.columns, last.values) };
    } finally {
      db.close();
    }
  } catch (e) {
    return { ok: false, output: `Error: ${(e as Error).message}` };
  }
}
