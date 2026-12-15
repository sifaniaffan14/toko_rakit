import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    // Saat development, /api diteruskan ke backend NestJS
    proxy: { '/api': 'http://localhost:3000' },
  },
});
