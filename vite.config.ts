import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const api = `http://localhost:${process.env.PORT ?? 3333}`;

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': api, '/media': api, '/sfx': api },
  },
  build: { outDir: 'dist', chunkSizeWarningLimit: 4000 },
});
