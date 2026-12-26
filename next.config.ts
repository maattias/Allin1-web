import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  turbopack: { root: __dirname },
  async redirects() {
    return [{ source: '/publicaciones', destination: '/explorar', permanent: false }];
  },
};

export default nextConfig;
