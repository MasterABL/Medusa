/** @type {import('next').NextConfig} */
const cspReportOnly = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://connect.pluggy.ai https://www.youtube.com https://s.ytimg.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com data:",
  "img-src 'self' data: blob: https://i.ytimg.com https://*.tile.openstreetmap.org https://*.googleapis.com https://*.gstatic.com",
  "media-src 'self' blob: data:",
  "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://connect.pluggy.ai https://www.openstreetmap.org https://open.spotify.com https://maps.google.com https://www.google.com",
  "connect-src 'self' https://*.supabase.co https://api.open-meteo.com https://nominatim.openstreetmap.org https://router.project-osrm.org",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['msedge-tts', 'ws'],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=(self)' },
          { key: 'Content-Security-Policy-Report-Only', value: cspReportOnly },
        ],
      },
    ];
  },
};

export default nextConfig;
