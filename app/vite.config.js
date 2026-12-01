import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

const base = '/Plink_app/'

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      injectRegister: 'script-defer',
      registerType: 'prompt',
      manifest: {
        id: base,
        name: 'Plink',
        short_name: 'Plink',
        lang: 'ru',
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#f5f5ec',
        theme_color: '#c5d6a5',
        icons: [
          { src: 'icons/plink-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/plink-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{html,js,css,svg,png,woff,woff2,webmanifest}'],
        navigateFallback: 'index.html',
        skipWaiting: false,
        clientsClaim: false,
      },
    }),
  ],
})
