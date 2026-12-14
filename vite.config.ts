import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/ — `vitest/config` re-exports vite's defineConfig with
// the `test` block typed.
export default defineConfig({
  plugins: [react()],
  base: './', // portable builds: works from a sub-path or a file:// bundle
  build: {
    target: 'es2022',
    // Rapier inlines its wasm as base64 inside one ~3.2 MB chunk; that is the
    // floor for the physics bundle, not a code-splitting failure.
    chunkSizeWarningLimit: 3500,
    // Keep the heavy vendors in their own chunks so game code stays cacheable.
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          if (id.includes('node_modules/@dimforge') || id.includes('@react-three/rapier')) return 'physics'
          if (id.includes('node_modules/three/')) return 'three'
          if (id.includes('@react-three/fiber') || id.includes('@react-three/drei')) return 'r3f'
          return undefined
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    globals: false,
  },
})
