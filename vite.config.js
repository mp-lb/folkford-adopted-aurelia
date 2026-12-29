import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  resolve: { preserveSymlinks: true, alias: { './src/game.css': './src/game.css?inline' } },
  optimizeDeps: { noDiscovery: true, include: [] },
  build: { target: 'esnext', minify: false, cssMinify: false },
  server: { watch: { ignored: ['**/.work/**'] } }
})
