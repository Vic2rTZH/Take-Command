import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Always put title, description and share-preview tags in the <head>, for every visitor.
  // Some link previewers (e.g. WhatsApp Desktop/Web) fetch like a normal browser and only read the <head>.
  htmlLimitedBots: /.*/,
};

export default nextConfig;
