/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@smartfarmer/contracts"],
  experimental: {
    optimizePackageImports: ["lucide-react", "recharts", "framer-motion"],
  },
};

export default nextConfig;
