import { config } from 'dotenv';
import type { NextConfig } from 'next';

// Usa o mesmo .env da raiz do projeto (MONGODB_URI, MONGODB_DB).
config({ path: '../.env', quiet: true });

const nextConfig: NextConfig = {
  images: { unoptimized: true },
};

export default nextConfig;
