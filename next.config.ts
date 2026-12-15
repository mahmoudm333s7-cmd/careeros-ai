import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // These two ship wasm/heavy PDF and DOCX machinery. Letting Next bundle them
  // into the server build breaks them, so keep them as real node modules.
  serverExternalPackages: ["unpdf", "mammoth"],
  poweredByHeader: false,
  outputFileTracingRoot: process.cwd(),
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }];
  },
};

export default nextConfig;
