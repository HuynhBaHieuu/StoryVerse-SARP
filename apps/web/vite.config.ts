/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  // Optional: VITE_DEV_API_PROXY=http://localhost:3000 serves the API under /api on the dev
  // server's own origin, so a second dev server on another port needs no CORS entry.
  const proxyTarget = loadEnv(mode, '../..', 'VITE_').VITE_DEV_API_PROXY;
  return {
    plugins: [react(), tailwindcss()],
    // The root .env is shared by every app.
    envDir: '../..',
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        // Consume shared TS source directly: no build step for the web app.
        '@storyverse/shared': fileURLToPath(
          new URL('../../packages/shared/src/index.ts', import.meta.url),
        ),
      },
    },
    server: {
      port: 5173,
      proxy: proxyTarget ? { '/api': proxyTarget, '/uploads': proxyTarget } : undefined,
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom', 'react-router-dom', '@tanstack/react-query'],
            gsap: ['gsap', '@gsap/react'],
            radix: [
              '@radix-ui/react-dialog',
              '@radix-ui/react-dropdown-menu',
              '@radix-ui/react-popover',
              '@radix-ui/react-select',
              '@radix-ui/react-tabs',
              '@radix-ui/react-tooltip',
            ],
          },
        },
      },
    },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}'],
      css: false,
    },
  };
});
