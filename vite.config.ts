import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * Injects the hashed files from the build into public/sw.js after bundling, so the
 * service worker can precache the whole app shell for offline use on first install.
 */
function precacheBuildAssets(): Plugin {
  let outDir = ''
  return {
    name: 'lifestudio-precache-assets',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const swPath = join(outDir, 'sw.js')
      if (!existsSync(swPath)) return
      const assetsDir = join(outDir, 'assets')
      const files = existsSync(assetsDir)
        ? readdirSync(assetsDir)
            .filter((name) => !name.endsWith('.map'))
            .sort()
            .map((name) => `./assets/${name}`)
        : []
      const marker = '/*__BUILD_ASSETS__*/[]'
      const source = readFileSync(swPath, 'utf8')
      if (!source.includes(marker)) {
        throw new Error('sw.js is missing the build-assets marker')
      }
      writeFileSync(swPath, source.replace(marker, JSON.stringify(files)))
    },
  }
}

const packageJson = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version?: string }

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), precacheBuildAssets()],
  define: {
    __APP_VERSION__: JSON.stringify(packageJson.version ?? '0.0.0'),
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
