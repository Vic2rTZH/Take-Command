import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Always put title, description and share-preview tags in the <head>, for every visitor.
  // Some link previewers (e.g. WhatsApp Desktop/Web) fetch like a normal browser and only read the <head>.
  // /launch was the first address of the Take Command page (26 Dec 2026). Shared links keep working.
  async redirects() {
    return [{ source: "/launch", destination: "/takecommand", permanent: true }];
  },
  htmlLimitedBots: /.*/,
};

export default nextConfig;
