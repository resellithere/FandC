import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.resolve(process.cwd()),
  serverExternalPackages: ["better-sqlite3"],
  outputFileTracingIncludes: {
    "/api/downloads/[releaseId]": ["./public/uploads/**/*"],
    "/api/uploads/[filename]": ["./public/uploads/**/*"],
  },
  poweredByHeader: false,
  experimental: {
    serverActions: {
      bodySizeLimit: "64mb",
    },
  },
};

export default nextConfig;
