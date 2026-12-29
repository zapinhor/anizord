import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  // Cada arquivo de banco sobe um Postgres na memória e aplica todas as migrações: muitos juntos derrubam o processo.
  test: { include: ['tests/**/*.test.ts'], hookTimeout: 40_000, testTimeout: 20_000, maxWorkers: 8 },
})
