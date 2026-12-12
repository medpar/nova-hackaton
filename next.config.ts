import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Every page reads the local data files at request time, so nothing is prerendered or cached.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
