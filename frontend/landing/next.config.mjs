/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Produce a minimal self-contained server for the Docker image.
  output: 'standalone',
  // Dev only: proxy /api/* to the local auth service so the same `/api` base
  // works in development. In production the nginx gateway handles /api.
  async rewrites() {
    if (process.env.NODE_ENV !== 'development') return [];
    const target = process.env.AUTH_PROXY_TARGET ?? 'http://127.0.0.1:8080';
    return [{ source: '/api/:path*', destination: `${target}/:path*` }];
  },
};

export default nextConfig;
