import type { NextConfig } from "next";

// The server reads data/ and the kit's JSON from disk at request time, so a
// deployment has to carry those files with every route's function.
const DATA_FILES = ["./data/*.json", "./data/es/*.json", "./kit_hackathon_networking/json/*.json"];

const nextConfig: NextConfig = {
  outputFileTracingIncludes: { "/*": DATA_FILES, "/api/**": DATA_FILES },
  outputFileTracingExcludes: { "/*": ["./data/local/**"], "/api/**": ["./data/local/**"] },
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
