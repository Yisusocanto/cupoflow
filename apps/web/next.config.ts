import type { NextConfig } from 'next';

const apiProxyTarget = process.env.API_PROXY_TARGET?.trim().replace(/\/+$/, '');

const nextConfig: NextConfig = {
  ...(process.env.NEXT_OUTPUT_STANDALONE === 'true' ? { output: 'standalone' as const } : {}),
  transpilePackages: ['@cupoflow/shared'],
  async headers() {
    return [
      {
        source: '/sw.js',
        headers: [
          { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
          { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
        ],
      },
    ];
  },
  ...(apiProxyTarget
    ? {
        async rewrites() {
          return [
            {
              source: '/api/v1/:path*',
              destination: `${apiProxyTarget}/api/v1/:path*`,
            },
          ];
        },
      }
    : {}),
};

export default nextConfig;
