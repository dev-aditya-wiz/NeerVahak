/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        navigateFallback: '/index.html',
        globPatterns: ['**/*.{js,css,html,ico,png,webp,avif,svg,json,mp3,woff2,glb}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-css',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-webfonts',
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
        ],
      },
      manifest: {
        name: 'NeerVahak - Vessel Stability Calculator',
        short_name: 'NeerVahak',
        description: 'Prevent capsizing of traditional Indian fishing craft',
        start_url: '/',
        display: 'standalone',
        background_color: '#f8fafc',
        theme_color: '#075985',
        orientation: 'portrait-primary',
        categories: ['utilities', 'safety', 'navigation'],
        icons: [
          {
            src: 'pwa-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
        shortcuts: [
          {
            name: 'Quick Check',
            url: '/#/check',
            description: 'Fast stability check',
          },
          {
            name: 'Boat Gallery',
            url: '/#/gallery',
            description: 'Browse all boat types',
          },
          {
            name: 'Safety History',
            url: '/#/history',
            description: 'View past checks',
          },
          {
            name: 'Learn / FAQ',
            url: '/#/faq',
            description: 'Safety tips and help',
          },
        ],
      },
      devOptions: {
        enabled: false,
        type: 'module',
      },
    }),
  ],
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/') || id.includes('node_modules/scheduler/')) return 'react-vendor';
          if (id.includes('node_modules/three/') || id.includes('node_modules/@react-three/') || id.includes('node_modules/three-stdlib/')) return 'three-vendor';
          if (id.includes('node_modules/recharts/') || id.includes('node_modules/d3-')) return 'charts-vendor';
          if (id.includes('node_modules/framer-motion/')) return 'motion-vendor';
          if (id.includes('node_modules/lucide-react/')) return 'icons-vendor';
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
  },
});