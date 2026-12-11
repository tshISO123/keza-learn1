import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';

// Fix for __dirname in ESM environment
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig(({ mode }) => {
  const loadedEnv = loadEnv(mode, process.cwd(), '');

  // Only non-secret values reach the browser bundle. API keys (Gemini, YouTube)
  // live on the backend and are never injected here.
  const env = {
    NODE_ENV: mode === 'production' ? 'production' : (loadedEnv.NODE_ENV || 'development'),
  };

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './'),
      },
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      chunkSizeWarningLimit: 800,
    },
    server: {
      proxy: {
        '/api': {
          target: 'http://localhost:3000',
          changeOrigin: true,
          secure: false,
        },
      },
    },
    define: {
      // Stringify the env object so Vite replaces 'process.env' with the object literal
      'process.env': JSON.stringify(env)
    }
  };
});