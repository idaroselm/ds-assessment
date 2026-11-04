/* Runs candidate Python in a Web Worker so long/infinite loops can be killed without freezing the page. */
importScripts("https://cdn.jsdelivr.net/pyodide/v0.27.2/full/pyodide.js");

const ready = loadPyodide();
const loadedFiles = new Set();

function cleanTraceback(msg) {
  // Drop Pyodide-internal frames; keep the candidate's own frames ("<exec>") and the error line.
  const lines = String(msg).split("\n");
  const firstUser = lines.findIndex((l) => l.includes('File "<exec>"'));
  if (firstUser < 0) return lines.filter((l) => !l.includes("/lib/python")).join("\n").trim();
  return ["Traceback (most recent call last):", ...lines.slice(firstUser)].join("\n").trim();
}

self.onmessage = async (e) => {
  const { id, code, files } = e.data;
  const out = [];
  try {
    const py = await ready;
    py.setStdout({ batched: (s) => out.push(s) });
    py.setStderr({ batched: (s) => out.push(s) });
    for (const f of files || []) {
      if (loadedFiles.has(f.name)) continue;
      const res = await fetch(f.url);
      if (!res.ok) throw new Error(`Could not load ${f.name} (${res.status})`);
      py.FS.writeFile(f.name, new Uint8Array(await res.arrayBuffer()));
      loadedFiles.add(f.name);
    }
    await py.loadPackagesFromImports(code, { messageCallback: () => {} });
    const ns = py.globals.get("dict")(); // fresh namespace each run
    try {
      await py.runPythonAsync(code, { globals: ns });
    } finally {
      ns.destroy();
    }
    self.postMessage({ id, ok: true, output: out.join("\n") });
  } catch (err) {
    const tb = cleanTraceback(err && err.message ? err.message : err);
    self.postMessage({ id, ok: false, output: (out.length ? out.join("\n") + "\n" : "") + tb });
  }
};
