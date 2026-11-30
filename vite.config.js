import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import path from 'path';

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['src/utils/__tests__/**/*.spec.js', 'server/__tests__/**/*.spec.js'],
  },
  server: {
    port: 5173,
    strictPort: true,
  },
});
