import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@firecrawl/anydoc"],
  outputFileTracingRoot: process.cwd(),
};

export default nextConfig;
