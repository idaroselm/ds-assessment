import type { NextConfig } from "next";

/**
 * The Python sandbox page runs candidates' untrusted code. "sandbox allow-scripts" forces an
 * opaque origin even if the page is opened directly, and connect-src limits network access
 * to the Pyodide CDN, so candidate code can't reach the app's API with an evaluator's
 * sign-in or send data anywhere else.
 */
const PY_SANDBOX_CSP = [
  "sandbox allow-scripts",
  "default-src 'none'",
  "script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob: https://cdn.jsdelivr.net",
  "worker-src blob:",
  "connect-src https://cdn.jsdelivr.net",
].join("; ");

const nextConfig: NextConfig = {
  // Candidate answers go through server actions; allow larger code/write-up payloads.
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  async headers() {
    return [
      {
        source: "/py-sandbox.html",
        headers: [
          { key: "Content-Security-Policy", value: PY_SANDBOX_CSP },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Cache-Control", value: "no-cache" },
        ],
      },
    ];
  },
};

export default nextConfig;
