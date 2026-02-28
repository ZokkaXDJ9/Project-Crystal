import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/Project-Crystal/',
  resolve: {
    alias: [
      { find: '@', replacement: '/src' },
    ],
  },
  // SPA fallback so /channels/... routes serve index.html on refresh
  appType: 'spa',
});
