import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the workspace root to this project. A stray lockfile higher up the
  // filesystem can otherwise make Next.js infer the wrong root directory.
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
