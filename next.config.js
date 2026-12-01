/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // The Playwright suite drives the app through 127.0.0.1; Next 16 treats that
  // as a cross-origin dev resource by default and blocks the client runtime.
  allowedDevOrigins: ['127.0.0.1'],
}

module.exports = nextConfig
