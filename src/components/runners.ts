"use client";

export type RunResult = { ok: boolean; output: string };

const PY_TIMEOUT_MS = 120_000;
const READY_TIMEOUT_MS = 30_000;
const SQLJS_BASE = "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/";

// ───────────── Python (Pyodide in a sandboxed frame) ─────────────
// Candidate code is untrusted, and evaluators run it while signed in. It runs inside
// /py-sandbox.html in an <iframe sandbox="allow-scripts"> (opaque origin, no network except
// the Pyodide CDN), so it can't use the evaluator's session or send data out. See that file.
type Pending = { resolve: (r: RunResult) => void; timer: ReturnType<typeof setTimeout> };
type FileSpec = { name: string; url: string };

let frame: HTMLIFrameElement | null = null;
let frameReady: Promise<HTMLIFrameElement> | null = null;
let seq = 0;
const pending = new Map<number, Pending>();
const fileCache = new Map<string, Promise<ArrayBuffer>>();

function settleAll(output: string) {
  pending.forEach((p) => {
    clearTimeout(p.timer);
    p.resolve({ ok: false, output });
  });
  pending.clear();
}

function onFrameMessage(e: MessageEvent) {
  if (!frame || e.source !== frame.contentWindow || e.origin !== "null") return;
  const d = e.data as { kind?: string; id?: number; ok?: boolean; output?: string; message?: string };
  if (d?.kind === "result" && typeof d.id === "number") {
    const p = pending.get(d.id);
    if (!p) return;
    clearTimeout(p.timer);
    pending.delete(d.id);
    p.resolve({ ok: !!d.ok, output: String(d.output ?? "") });
  } else if (d?.kind === "fatal") {
    resetPython(`Python failed to start: ${d.message ?? "unknown error"}. Check your connection and try again.`);
  }
}

function getFrame(): Promise<HTMLIFrameElement> {
  if (frameReady) return frameReady;
  frameReady = new Promise((resolve) => {
    const f = document.createElement("iframe");
    f.setAttribute("sandbox", "allow-scripts"); // never add allow-same-origin
    f.setAttribute("aria-hidden", "true");
    f.tabIndex = -1;
    f.style.display = "none";
    f.src = "/py-sandbox.html";
    const onReady = (e: MessageEvent) => {
      if (e.source === f.contentWindow && (e.data as { kind?: string })?.kind === "ready") {
        f.dataset.ready = "1";
        window.removeEventListener("message", onReady);
        resolve(f);
      }
    };
    window.addEventListener("message", onReady);
    frame = f;
    document.body.appendChild(f);
    // If the sandbox never reports ready (e.g. it was blocked or the page stalled), rebuild it.
    setTimeout(() => {
      if (frame === f && f.dataset.ready !== "1") {
        window.removeEventListener("message", onReady);
        f.remove();
        frame = null;
        frameReady = null;
        getFrame().then(resolve);
      }
    }, READY_TIMEOUT_MS);
  });
  window.removeEventListener("message", onFrameMessage);
  window.addEventListener("message", onFrameMessage);
  return frameReady;
}

/** Tear down the sandbox (stopping any running code); the next run starts a fresh one. */
function resetPython(reason: string) {
  frame?.remove();
  frame = null;
  frameReady = null;
  settleAll(reason);
}

/** Stop the code that's currently running (Stop button). */
export function stopPython() {
  resetPython("Stopped.");
}

/** Start downloading Pyodide early so the first Run is faster. */
export function warmPython() {
  if (typeof window !== "undefined") void getFrame();
}

/** The app fetches dataset files itself and hands the bytes to the sandbox, which has no access to the app. */
function loadFile(url: string) {
  if (!fileCache.has(url)) {
    fileCache.set(
      url,
      fetch(url).then((r) => {
        if (!r.ok) throw new Error(`Could not load ${url} (${r.status})`);
        return r.arrayBuffer();
      }),
    );
  }
  return fileCache.get(url)!;
}

export async function runPython(code: string, files: FileSpec[] = []): Promise<RunResult> {
  let payload: { name: string; bytes: ArrayBuffer }[];
  try {
    payload = await Promise.all(files.map(async (f) => ({ name: f.name, bytes: (await loadFile(f.url)).slice(0) })));
  } catch (e) {
    fileCache.clear();
    return { ok: false, output: `Error: ${(e as Error).message}` };
  }
  const id = ++seq;
  return new Promise((resolve) => {
    // The timeout covers starting the sandbox as well as running, so a stalled start can't hang forever.
    const timer = setTimeout(
      () => resetPython("Stopped: the run took longer than 2 minutes (infinite loop, or Python couldn't load)."),
      PY_TIMEOUT_MS,
    );
    pending.set(id, { resolve, timer });
    getFrame().then((f) => {
      if (pending.has(id)) f.contentWindow?.postMessage({ kind: "run", id, code, files: payload }, "*");
    });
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
