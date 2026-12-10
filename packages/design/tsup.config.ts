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
    // Served to the browser from the package as it is (not pre-bundled), so its bare imports resolve
    // like a screen's: the adapters mount with the project's own framework, which is never bundled
    // here. One shared chunk holds the core, so every adapter talks to the same frame state.
    entry: {
      index: 'src/runtime/index.ts',
      react: 'src/runtime/react.ts',
      preact: 'src/runtime/preact.ts',
      solid: 'src/runtime/solid.ts',
      vue: 'src/runtime/vue.ts',
      svelte: 'src/runtime/svelte.ts',
      angular: 'src/runtime/angular.ts',
      vanilla: 'src/runtime/vanilla.ts',
    },
    format: 'esm',
    platform: 'browser',
    target: 'es2022',
    outDir: 'dist/runtime',
    clean: false,
    splitting: true,
    external: [
      /^react($|\/)/,
      /^react-dom($|\/)/,
      /^preact($|\/)/,
      /^solid-js($|\/)/,
      'vue',
      /^svelte($|\/)/,
      /^@angular\//,
      'modern-screenshot',
    ],
    async onSuccess() {
      fs.copyFileSync('src/runtime/base.css', 'dist/runtime/base.css')
      fs.copyFileSync('src/runtime/plain.css', 'dist/runtime/plain.css')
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
