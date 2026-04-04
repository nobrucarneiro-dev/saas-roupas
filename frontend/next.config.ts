import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
      },
      {
        protocol: 'https',
        hostname: 'pub-7fc6c7760e5b456b96a4799779ad9cf2.r2.dev',
      },
    ],
  },
};

export default nextConfig;
