import fs from 'node:fs'
import path from 'node:path'

/**
 * What renders a screen. foss-design ships no UI framework: a screen is written in the project's
 * own framework and mounted with the project's own copy of it, through the runtime adapter of the
 * same name (`src/runtime/<framework>.ts`). `vanilla` screens build their own DOM; Astro screens
 * render on the server (`server/astro.ts`).
 */
export const FRAMEWORKS = ['react', 'preact', 'solid', 'vue', 'svelte', 'angular', 'astro', 'vanilla'] as const
export type Framework = (typeof FRAMEWORKS)[number]

/** Frameworks whose components are written in `.tsx`/`.jsx`. */
const JSX_FRAMEWORKS: Framework[] = ['react', 'preact', 'solid']

/** Frameworks a screen file's extension names on its own. */
const BY_EXTENSION: Record<string, Framework> = { '.vue': 'vue', '.svelte': 'svelte', '.astro': 'astro' }

/** Every extension a screen may have, besides `.html`. */
export const MODULE_EXTENSIONS = ['.tsx', '.jsx', '.ts', '.js', '.mjs', '.vue', '.svelte', '.astro']

/**
 * The packages that tell a project's framework, most specific first: an Astro site with React
 * islands is an Astro project, a Next.js app a React one.
 */
const MARKERS: [Framework, string[]][] = [
  ['astro', ['astro']],
  ['angular', ['@angular/core']],
  ['svelte', ['svelte', '@sveltejs/kit']],
  ['vue', ['vue', 'nuxt']],
  ['solid', ['solid-js']],
  ['preact', ['preact']],
  ['react', ['react', 'next']],
]

/** The package each framework's adapter imports at run time, from the project. */
export const FRAMEWORK_PACKAGE: Record<Framework, string | null> = {
  react: 'react-dom',
  preact: 'preact',
  solid: 'solid-js',
  vue: 'vue',
  svelte: 'svelte',
  angular: '@angular/platform-browser',
  astro: 'astro',
  vanilla: null,
}

/** The dependencies a `package.json` declares, all kinds together. */
export function declaredPackages(dir: string): Set<string> {
  try {
    const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'))
    return new Set(
      ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'].flatMap((field) =>
        Object.keys(manifest[field] ?? {}),
      ),
    )
  } catch {
    return new Set()
  }
}

/** The framework the project's `package.json` (or the app's, in a monorepo) points to; `vanilla` when none. */
export function detectFramework(dirs: string[]): Framework {
  const declared = new Set(dirs.flatMap((dir) => [...declaredPackages(dir)]))
  for (const [framework, markers] of MARKERS) if (markers.some((name) => declared.has(name))) return framework
  return 'vanilla'
}

/**
 * The framework that renders `file` in a project whose framework is `primary`: the extension when
 * it names one (`.vue`, `.svelte`, `.astro`); for `.tsx`/`.jsx` the project's JSX framework (React
 * in an Astro or Vue project that has React too); for `.ts`/`.js` the project's framework (an
 * Angular component, a React component, or a vanilla screen). Null for files that are no screen.
 */
export function screenFramework(file: string, primary: Framework, declared: Set<string>): Framework | 'html' | null {
  const ext = path.extname(file).toLowerCase()
  if (ext === '.html' || ext === '.htm') return 'html'
  if (BY_EXTENSION[ext]) return BY_EXTENSION[ext]!
  if (ext === '.tsx' || ext === '.jsx') {
    if (JSX_FRAMEWORKS.includes(primary)) return primary
    for (const framework of JSX_FRAMEWORKS)
      if (MARKERS.find(([name]) => name === framework)![1].some((pkg) => declared.has(pkg))) return framework
    return 'react'
  }
  if (ext === '.ts' || ext === '.js' || ext === '.mjs') {
    if (primary === 'angular' || JSX_FRAMEWORKS.includes(primary)) return primary
    return 'vanilla'
  }
  return null
}
