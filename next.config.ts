import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // No Next.js badge over the app in development; compile and runtime errors still show.
  devIndicators: false,
  experimental: { agentUpgrade: false },
  // The share image route reads the archetype art from disk, so make sure it ships with that function.
  outputFileTracingIncludes: { "/s/[token]/image": ["./public/archetypes/share/**/*"] },
};

export default nextConfig;
