/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "mitratelurjogja.com", pathname: "/uploads/**" },
      { protocol: "http", hostname: "127.0.0.1", port: "1337", pathname: "/uploads/**" },
      { protocol: "http", hostname: "localhost", port: "1337", pathname: "/uploads/**" },
    ],
    formats: ["image/avif", "image/webp"],
    // Simpan cache gambar hasil optimasi 30 hari (default 60 detik memicu re-encode terus-terusan).
    minimumCacheTTL: 2592000,
  },
  staticPageGenerationTimeout: 180,

  async headers() {
    return [
      {
        source: "/img/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
      {
        source: "/logo-mtj.png",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
    ];
  },

  /**
   * www.mitratelurjogja.com -> mitratelurjogja.com (308 permanen).
   */
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.mitratelurjogja.com" }],
        destination: "https://mitratelurjogja.com/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
