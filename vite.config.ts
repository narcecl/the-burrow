import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';

export default defineConfig({
  root: resolve(import.meta.dirname, 'client'),
  plugins: [react(), tailwindcss()],
  // Solo para `bun run dev`. `changeOrigin: false` conserva el Host del navegador,
  // que el servidor compara con Origin. No usar `--host`: a través del proxy
  // cualquier equipo de la red llegaría como localhost y podría escribir en el panel.
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: `http://localhost:${process.env.BURROW_PORT ?? process.env.PORT ?? 7780}`,
        changeOrigin: false,
      },
    },
  },
  build: {
    outDir: resolve(import.meta.dirname, 'client', 'dist'),
    emptyOutDir: true,
    // Everything the family needs must be servable from the LAN box itself.
    // No CDN, no remote font, no external asset — the app has to work with the
    // internet unplugged.
    assetsInlineLimit: 4096,
  },
});
