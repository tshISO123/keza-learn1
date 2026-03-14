import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';

// Fix for __dirname in ESM environment
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig(({ mode }) => {
  const loadedEnv = loadEnv(mode, process.cwd(), '');

  // Cherry-pick specific environment variables to pass to the client.
  // This prevents leaking sensitive system variables and ensures API_KEY is available.
  const env = {
    API_KEY: loadedEnv.API_KEY || process.env.API_KEY,
    NODE_ENV: loadedEnv.NODE_ENV || process.env.NODE_ENV || 'development',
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
      chunkSizeWarningLimit: 1600,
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