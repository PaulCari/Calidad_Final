import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['lighthouse', 'playwright', '@axe-core/playwright'],
};

export default nextConfig;
