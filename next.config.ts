// 📍 File: next.config.ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  compress: true,
  poweredByHeader: false,
  typescript: {
    ignoreBuildErrors: process.env.SKIP_TYPECHECK === "1",
  },

  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 31536000,
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },

  async headers() {
    return [
      {
        source: "/images/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/uploads/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" },
        ],
      },
      {
        source: "/icons/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
    ];
  },

  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
      allowedOrigins: [
        "*.ts.net",
        "operation.tail8ab181.ts.net",
        "op-mainpc.tail8ab181.ts.net:8443",
        "*.trycloudflare.com",
        "maintechvn.com.vn",
        "*.maintechvn.com.vn",
        "maintechvn.com",
        "*.maintechvn.com",
        "100.95.186.46:3001",
        "100.95.186.46:3002",
        "100.119.211.27:3002",
        "192.168.1.106:3001",
        "192.168.1.106:3002",
        "192.168.1.107:3002",
        "localhost:3001",
        "localhost:3002",
        "127.0.0.1:3001",
        "127.0.0.1:3002",
      ],
    },
  },
};

export default nextConfig;
