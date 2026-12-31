import type { NextConfig } from "next";
import { IS_POKEBATTLER_SITE } from "./lib/site";

// Only for pokechespin.pokebattler.com, see lib/site.ts.
const pokebattlerSite: NextConfig = {
  // A container with only the files the server needs.
  output: "standalone",
  // "route.site.ts" files exist only on that site.
  pageExtensions: ["site.ts", "tsx", "ts"],
  // Pictures come straight from their own servers: no picture service here, and no sharp in the container.
  images: { unoptimized: true },
  outputFileTracingExcludes: { "*": ["node_modules/@img/**", "node_modules/sharp/**"] },
  poweredByHeader: false,
  async headers() {
    return [{ source: "/(.*)", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
};

const nextConfig: NextConfig = {
  experimental: {
    agentUpgrade: "security",
  },
  API_URL: process.env.NEXT_PUBLIC_API_URL,
  API_PB_URL: process.env.NEXT_PUBLIC_POKEBATTLER_API,
  API_STATIC_PB_URL: process.env.NEXT_PUBLIC_STATIC_POKEBATTLER_API,
  API_MONGODB_URI: process.env.MONGODB_URI,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    domains: ['raw.githubusercontent.com', 'img.pokemondb.net', 'static.pokebattler.com'],
  },
  async rewrites() {
    return [
      {
        source: '/api/pokemonImages',
        destination: `${process.env.NEXT_PUBLIC_STATIC_POKEBATTLER_API}pokemonImages.json`,
      },
      {
        source: '/api/pokemonNames',
        destination: `${process.env.NEXT_PUBLIC_STATIC_POKEBATTLER_API}locales/en-US/constants.json`,
      }
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Access-Control-Allow-Origin',
            value: '*',
          },
          {
            key: 'Access-Control-Allow-Methods',
            value: 'GET, POST, PUT, DELETE, PATCH, OPTIONS',
          },
          {
            key: 'Access-Control-Allow-Headers',
            value: 'X-Requested-With, Content-Type, Authorization',
          },
        ],
      },
    ];
  },
  ...(IS_POKEBATTLER_SITE ? pokebattlerSite : {}),
};

export default nextConfig;