import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

const needsOwnProcess = [
  'tests/unit/*OgImage.test.tsx',
  'tests/unit/AccountSettings.test.tsx',
  'tests/unit/MapContainerLazy.test.tsx',
  'tests/unit/panelStore.test.tsx',
  'tests/unit/useShopSelection.test.tsx',
]

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    setupFiles: './tests/setupTests.ts',
    pool: 'vmForks',
    maxWorkers: 4,
    projects: [
      { extends: true, test: { name: 'node', environment: 'node', include: ['tests/**/*.test.ts'] } },
      { extends: true, test: { name: 'jsdom', environment: 'jsdom', include: ['tests/**/*.test.tsx'], exclude: needsOwnProcess } },
      { extends: true, test: { name: 'forks', environment: 'jsdom', pool: 'forks', include: needsOwnProcess, testTimeout: 20_000 } },
    ],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './'),
    },
  },
})
