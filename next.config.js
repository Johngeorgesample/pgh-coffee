const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
})

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
      {
        protocol: 'https',
        hostname: 'api.mapbox.com',
        pathname: '/styles/v1/mapbox/dark-v11/static/**',
      },
    ],
  },
  rewrites: async () => [{ source: '/api-docs', destination: '/api-docs/index.html' }],
  env: {
    MAPBOX_ACCESS_TOKEN: process.env.MAPBOX_ACCESS_TOKEN,
    NETLIFY_CONTEXT: process.env.CONTEXT ?? '',
  },
  // Static OG routes read these at build time, but /u/[id] renders on demand and
  // file tracing doesn't follow readFileSync(process.cwd()) into the bundle.
  // Anything app/utils/ogFonts.ts reads has to be listed here too.
  outputFileTracingIncludes: {
    '/u/[id]/opengraph-image': ['./public/logo_with_no_text_transparent*.png', './public/Inter-*.ttf'],
    '/shops/[slug]/opengraph-image': ['./public/logo_with_no_text_transparent_108.png', './public/Inter-*.ttf'],
    '/news/[slug]/opengraph-image': ['./public/logo_with_no_text_transparent_108.png', './public/Inter-*.ttf'],
    '/roasters/[slug]/opengraph-image': ['./public/logo_with_no_text_transparent_108.png', './public/Inter-*.ttf'],
    '/companies/[slug]/opengraph-image': ['./public/logo_with_no_text_transparent_108.png', './public/Inter-*.ttf'],
    '/neighborhoods/[slug]/opengraph-image': ['./public/logo_with_no_text_transparent_108.png', './public/Inter-*.ttf'],
    '/advent/[day]/og': ['./public/Gelasio-Regular.woff', './public/Inter-*.ttf', './public/advent/og/**'],
  },
  // @datadog/pprof is a native addon and can't be bundled
  serverExternalPackages: ['@pyroscope/nodejs', '@datadog/pprof'],
}

module.exports = withBundleAnalyzer(nextConfig)
