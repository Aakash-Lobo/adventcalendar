import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // This app requires server execution (auth, date locks, private media).
  // Never switch to `output: "export"`.
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
