import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    qualities: [75, 85],
  },
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    agentUpgrade: "security",
  },
  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": {
        condition: {
          all: [{ not: { path: /\.module\.css$/ } }],
        },
        loaders: [
          {
            loader: "@tailwindcss/turbopack",
            options: {
              base: process.cwd(),
            },
          },
        ],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
