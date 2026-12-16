import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/orbit", destination: "/orbit.html", permanent: false },
      { source: "/undertone", destination: "/undertone/index.html", permanent: false },
    ];
  },
  // The share image route reads the archetype art from disk, so make sure it ships with that function.
  outputFileTracingIncludes: { "/s/[token]/image": ["./public/archetypes/share/**/*"] },
};

export default nextConfig;
