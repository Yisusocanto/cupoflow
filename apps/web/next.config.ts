import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const apiProxyTarget = process.env.API_PROXY_TARGET?.trim().replace(/\/+$/, '');

const nextConfig: NextConfig = {
  ...(process.env.NEXT_OUTPUT_STANDALONE === 'true' ? { output: 'standalone' as const } : {}),
  transpilePackages: ['@cupoflow/shared'],
  async redirects() {
    return [
      {
        source: '/calculadora-cancelaciones',
        destination: '/es/calculadora-cancelaciones',
        permanent: true,
      },
      {
        source: '/para/:slug',
        destination: '/es/para/:slug',
        permanent: true,
      },
      {
        source: '/comparar/:slug',
        destination: '/es/comparar/:slug',
        permanent: true,
      },
      {
        source: '/privacidad',
        destination: '/es/privacidad',
        permanent: true,
      },
      {
        source: '/terminos',
        destination: '/es/terminos',
        permanent: true,
      },
    ];
  },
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

export default withNextIntl(nextConfig);
