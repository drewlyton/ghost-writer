import { defineConfig } from 'vite';

export default defineConfig({
  build: {
    lib: {
      entry: './src/index.ts',
      formats: ['es'],
      fileName: 'index'
    },
    target: 'node18',
    rollupOptions: {
      external: ['@tryghost/admin-api', 'commander', 'dotenv', 'marked', 'turndown', 'fs', 'path']
    }
  }
});