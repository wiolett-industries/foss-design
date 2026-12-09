import fs from 'node:fs'
import { defineConfig } from 'tsup'

export default defineConfig([
  {
    entry: { cli: 'src/cli/index.ts' },
    format: 'esm',
    platform: 'node',
    target: 'node20',
    outDir: 'dist',
    clean: false,
    splitting: false,
    sourcemap: false,
    banner: { js: '#!/usr/bin/env node' },
  },
  {
    // Served to the browser from the package, so it keeps bare imports for the dev server to resolve.
    // `runtime/vue` is the same runtime for Vue projects; one of the two loads per project.
    entry: { 'runtime/index': 'src/runtime/index.tsx', 'runtime/vue': 'src/runtime/vue.ts' },
    format: 'esm',
    platform: 'browser',
    target: 'es2022',
    outDir: 'dist',
    clean: false,
    splitting: false,
    external: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'vue', 'modern-screenshot'],
    esbuildOptions(options) {
      options.jsx = 'automatic'
    },
    async onSuccess() {
      fs.copyFileSync('src/runtime/base.css', 'dist/runtime/base.css')
    },
  },
  {
    // Inlined by `design page` into the HTML files of a page: one small script, no imports.
    entry: { 'runtime/page': 'src/runtime/page.ts' },
    format: 'iife',
    platform: 'browser',
    target: 'es2020',
    outDir: 'dist',
    clean: false,
    splitting: false,
    minify: true,
    outExtension: () => ({ js: '.js' }),
  },
])
