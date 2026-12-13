import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // These two ship wasm/heavy PDF and DOCX machinery. Letting Next bundle them
  // into the server build breaks them, so keep them as real node modules.
  serverExternalPackages: ["unpdf", "mammoth"],
  poweredByHeader: false,
};

export default nextConfig;
