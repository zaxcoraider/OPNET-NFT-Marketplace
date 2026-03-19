const path = require('path')

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: path.join(__dirname),

  images: {
    unoptimized: true,
  },

  // Ensure better-sqlite3 native binary is never bundled — it is required
  // at runtime only. On Vercel serverless the module will fail to load and
  // every DB helper already has a try/catch that falls back to mock data.
  serverExternalPackages: ['better-sqlite3', 'ws'],

  webpack: (config, { isServer }) => {
    if (isServer) {
      const existing = Array.isArray(config.externals)
        ? config.externals
        : [config.externals ?? []].flat()

      config.externals = [
        ...existing,
        'better-sqlite3',
        'ws',
        ({ request }, callback) => {
          if (
            request &&
            (request.startsWith('node:') ||
              request === 'path' ||
              request === 'fs' ||
              request === 'http' ||
              request === 'https' ||
              request === 'net' ||
              request === 'tls')
          ) {
            return callback(null, `commonjs ${request}`)
          }
          callback()
        },
      ]
    }

    // Suppress "Critical dependency" warnings from better-sqlite3
    config.ignoreWarnings = [
      ...(config.ignoreWarnings ?? []),
      { module: /better-sqlite3/ },
    ]

    return config
  },

  // On Vercel, skip static generation errors from DB-dependent pages
  // by treating them as client-side rendered
}

module.exports = nextConfig
