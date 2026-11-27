import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

/**
 * Vite config for the Chrome Extension popup only.
 * Background and content scripts are built via the build.mjs script.
 */
export default defineConfig({
  plugins: [react()],
  root: resolve(__dirname, 'src/popup'),
  publicDir: resolve(__dirname, 'public'),
  define: {
    __EXT_APP_NAME__: JSON.stringify(process.env.VITE_APP_NAME || 'PitchPilot'),
    __EXT_APP_URL__: JSON.stringify(process.env.VITE_APP_URL || 'http://localhost:5173'),
    __EXT_API_URL__: JSON.stringify(process.env.VITE_API_URL || 'http://localhost:5000'),
  },
  build: {
    outDir: resolve(__dirname, 'dist'),
    emptyOutDir: true,
    target: 'esnext',
    minify: false,
    sourcemap: true,
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
});
