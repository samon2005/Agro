import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Solo en desarrollo: abrir la app también en 127.0.0.1 (otra sesión para probar roles)
  allowedDevOrigins: ['127.0.0.1'],
};

export default nextConfig;
