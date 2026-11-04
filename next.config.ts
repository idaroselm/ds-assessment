import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Candidate answers go through server actions; allow larger code/write-up payloads.
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
};

export default nextConfig;
