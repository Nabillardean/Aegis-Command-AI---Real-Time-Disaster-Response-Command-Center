import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Avoid intermittent EPERM lock issues on .next inside OneDrive-synced folders.
  distDir: ".next-cache",
};

export default nextConfig;
