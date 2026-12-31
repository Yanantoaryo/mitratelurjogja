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
  },
  staticPageGenerationTimeout: 180,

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
