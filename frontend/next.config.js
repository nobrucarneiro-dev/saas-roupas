/** @type {import('next').NextConfig} */
const nextConfig = {
  // Produção: Standalone output para Docker
  output: 'standalone',

  // Configurações de imagem
  images: {
    domains: [
      'localhost',
      'seu-bucket.r2.cloudflarestorage.com', // Cloudflare R2
      // Adicione outros domínios conforme necessário
    ],
    formats: ['image/webp', 'image/avif'],
  },

  // Configurações React
  reactStrictMode: true,

  // Configurações de compilação
  swcMinify: true,

  // Compressão
  compress: true,

  // Headers de segurança
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
    ];
  },

  // Variáveis de ambiente públicas
  env: {
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  },

  // Configurações de build
  webpack: (config, { isServer }) => {
    // Configurações customizadas do webpack
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
      };
    }
    return config;
  },

  // Diretórios a serem ignorados
  eslint: {
    // ATENÇÃO: Apenas para produção rápida. Remove em desenvolvimento!
    ignoreDuringBuilds: false,
  },

  typescript: {
    // ATENÇÃO: Apenas se o TypeScript estiver 100% correto
    ignoreBuildErrors: false,
  },
};

module.exports = nextConfig;
