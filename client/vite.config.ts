import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/Weather-Explorer-CI-CD/',
  server: {
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
});
