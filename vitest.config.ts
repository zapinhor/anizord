import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  // Cada arquivo de banco aplica todas as migrações ao abrir.
  test: { include: ['tests/**/*.test.ts'], hookTimeout: 40_000 },
})
