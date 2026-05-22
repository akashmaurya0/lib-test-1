import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: { ignoreBuildErrors: true },
  reactStrictMode: false,
  serverExternalPackages: ['xlsx', 'nodemailer'],
};

export default nextConfig;
