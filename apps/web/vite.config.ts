import tailwind from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const api = process.env.API_URL ?? 'http://localhost:3400';

export default defineConfig({
  base: './',
  plugins: [
    react(), tailwind(),
    VitePWA({
      registerType: 'prompt', includeAssets: ['icon.svg', 'icon-180.png'],
      manifest: {
        name: 'LIFE JOURNEY: Beyond the World', short_name: 'Life Journey', description: 'Your life, your choices, your universe. A life simulation board game.', lang: 'th', display: 'fullscreen', display_override: ['fullscreen', 'standalone'],
        background_color: '#0f3b52', theme_color: '#0f3b52', start_url: './', scope: './', categories: ['games'],
        icons: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'], navigateFallback: 'index.html', navigateFallbackDenylist: [/^\/api/, /^\/socket\.io/], maximumFileSizeToCacheInBytes: 4_000_000 },
    }),
  ],
  build: {
    target: 'es2022', chunkSizeWarningLimit: 900,
    rollupOptions: { output: { manualChunks: (id) => (/node_modules.(three|@react-three)/.test(id) ? 'three' : /node_modules/.test(id) ? 'vendor' : /packages.(content|localization)/.test(id) ? 'content' : undefined) } },
  },
  server: { port: 5411, strictPort: true, proxy: { '/api': api, '/socket.io': { target: api, ws: true } } },
  preview: { port: 4111, strictPort: true, proxy: { '/api': api, '/socket.io': { target: api, ws: true } } },
});
