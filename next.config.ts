import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow pet photos served from Supabase Storage.
  // Replace <your-project-ref> once your Supabase project exists,
  // or keep the wildcard while developing.
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
};

export default nextConfig;
