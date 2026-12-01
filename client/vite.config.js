import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => ({
  // Preview builds (served under /arc behind a proxy) need a base path;
  // production builds keep the default '/' (Vercel or Express static root).
  base: process.env.VITE_APP_BASE || '/',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Dev proxy: the client talks to /api on the same origin, Vite forwards to
    // the Express server - no CORS setup needed during local development.
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
}));
