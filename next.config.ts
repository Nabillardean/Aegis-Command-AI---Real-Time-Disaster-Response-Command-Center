import type { NextConfig } from "next";

const isVercel = process.env.VERCEL === "1";

const nextConfig: NextConfig = {
  // Avoid intermittent EPERM lock issues on .next inside OneDrive-synced folders.
  distDir: isVercel ? ".next" : ".next-cache",
};

export default nextConfig;
