import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => ({
  base: mode === 'pages' ? '/plazma-cabinet/' : '/',
  build: {
    outDir: 'dist/client',
    rollupOptions: {
      output: {
        // Serve the module worker with a JavaScript MIME type on static hosts.
        assetFileNames: (asset) =>
          asset.names.some((name) => name.endsWith('.mjs'))
            ? 'assets/[name]-[hash].js'
            : 'assets/[name]-[hash][extname]',
      },
    },
  },
  plugins: [react()],
}))
