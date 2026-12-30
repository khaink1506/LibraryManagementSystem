import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: { port: 5180, strictPort: true }, // 5173 is the library frontend
  test: { environment: 'node' },
})
