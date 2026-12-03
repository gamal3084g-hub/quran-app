import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icons/icon.svg'],
      manifest: {
        name: 'القرآن الكريم',
        short_name: 'القرآن الكريم',
        description: 'تلاوات القرآن الكريم ومواقيت الصلاة',
        lang: 'ar',
        dir: 'rtl',
        display: 'standalone',
        start_url: '/',
        background_color: '#092a23',
        theme_color: '#092a23',
        icons: [{ src: '/icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }]
      },
      workbox: {
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,svg,json,woff2}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: { cacheName: 'google-fonts', expiration: { maxEntries: 12, maxAgeSeconds: 31536000 } }
          },
          {
            urlPattern: /^https:\/\/cdn\.mp3quran\.net\/.*/i,
            handler: 'CacheFirst',
            options: { cacheName: 'quran-audio', expiration: { maxEntries: 20, maxAgeSeconds: 2592000 } }
          },
          {
            urlPattern: /\/adhans\/.*\.mp3$/i,
            handler: 'CacheFirst',
            options: { cacheName: 'adhan-audio', expiration: { maxEntries: 7, maxAgeSeconds: 31536000 } }
          }
        ]
      }
    })
  ],
  build: { chunkSizeWarningLimit: 1600 }
});
