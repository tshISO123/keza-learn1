import { defineConfig } from 'vitest/config'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

// Restrict Vitest discovery to project unit/integration tests and exclude e2e/playwright specs.
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
  test: {
    include: [
      '**/__tests__/**/*.{test,spec}.{ts,tsx,js,jsx}',
      'src/**/*.{test,spec}.{ts,tsx,js,jsx}',
      'core/**/*.{test,spec}.{ts,tsx,js,jsx}',
      'services/**/*.{test,spec}.{ts,tsx,js,jsx}',
      'components/**/*.{test,spec}.{ts,tsx,js,jsx}',
      'hooks/**/*.{test,spec}.{ts,tsx,js,jsx}',
      'agents/**/*.{test,spec}.{ts,tsx}',
      'backend/src/**/*.{test,spec}.ts'
    ],
    exclude: ['e2e/**', '**/e2e/**', 'test-results/**', 'node_modules/**'],
    setupFiles: ['test/setup-vitest.ts'],
    globals: true
  }
})
