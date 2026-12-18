import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/directory",
        destination: "/search",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
