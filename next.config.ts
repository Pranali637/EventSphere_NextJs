import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],//A loader is a tool that processes a particular type of file so that the bundler can handle it.
        //@tailwindcss/turbopack ,it connects Tailwind CSS processing with Turbopack.
        as: "*.css", //* means any file name
      },
    },
  },
};

export default nextConfig;
