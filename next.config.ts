import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  serverExternalPackages: ["@takumi-rs/core", "@takumi-rs/image-response", "@takumi-rs/helpers"],
};

export default nextConfig;
