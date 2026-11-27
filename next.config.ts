import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['exceljs', 'jspdf', 'jspdf-autotable'],
  devIndicators: false,
};

export default nextConfig;
