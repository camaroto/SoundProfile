import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pg", "sharp"],
  experimental: {
    // O formulário de perfil aceita banners de até 10 MB e avatares de até 2 MB.
    serverActions: { bodySizeLimit: "12mb" },
  },
};

export default nextConfig;
