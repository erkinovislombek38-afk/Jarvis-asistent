import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { nodePolyfills } from 'vite-plugin-node-polyfills'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    nodePolyfills({
      // Telegram ishlashi uchun kerakli bo'lgan barcha "tarjimon"larni yoqamiz
      include: ['buffer', 'util', 'stream', 'crypto', 'events', 'path'],
      globals: {
        Buffer: true,
        global: true,
        process: true,
      },
    }), 
  ],
})