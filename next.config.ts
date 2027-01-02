import { withEve } from "eve/next";
import type { NextConfig } from "next";
import { CONCEPT_SITES_PATH, CONCEPT_SITES_SERVICE } from "./lib/concept-sites";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: { viewTransition: true, globalNotFound: true },
  async redirects() {
    return [
      {
        source: CONCEPT_SITES_PATH,
        destination: `/sample/${CONCEPT_SITES_SERVICE}`,
        permanent: false,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.convex.cloud",
      },
      {
        protocol: "https",
        hostname: "i.ytimg.com",
        pathname: "/vi/**",
      },
    ],
  },
};

/** Runs the AI Twin in `agent/` beside the site, at `/eve/v1/*`. */
export default withEve(nextConfig);
