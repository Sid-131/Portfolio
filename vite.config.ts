import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Two pages: the regular site, and the small-town UP version at /mirzapur/
  build: { rollupOptions: { input: ['index.html', 'mirzapur/index.html'] } },
})
