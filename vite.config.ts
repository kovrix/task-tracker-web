import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    // Тести лише на чисту логіку (api, повідомлення), без DOM
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // fetch підміняємо через vi.stubGlobal: скидати підміну автоматично між тестами
    unstubGlobals: true,
  },
})
