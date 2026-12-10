import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import { type Alias, type InlineConfig, loadConfigFromFile, type Plugin, type PluginOption } from 'vite'
import { FRAMEWORKS, type Framework } from '../core/framework'
import { type DesignPaths, PKG } from '../core/paths'
import type { DesignProject } from '../core/project'
import { toPosix } from '../core/text'
import { designCodeGuard } from './css-guard'
import { findPackageDir } from './links'

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** `@design/runtime`, `@system/…` and the aliases from design.json. */
export function aliases(project: DesignProject): Alias[] {
  const { paths } = project
  const list: Alias[] = [
    // Screens import the runtime adapter of their framework: `@design/runtime` is the project's
    // framework's, `@design/runtime/vue` names one, `@design/runtime/core` is the framework-free part.
    // `foss-design-cli` is this CLI's own copy (links.ts); `foss-design` may be the app's.
    { find: /^@design\/runtime\/core$/, replacement: 'foss-design-cli/runtime' },
    {
      find: new RegExp(`^@design\\/runtime\\/(${FRAMEWORKS.filter((name) => name !== 'astro').join('|')})$`),
      replacement: 'foss-design-cli/runtime/$1',
    },
    {
      find: /^@design\/runtime$/,
      replacement: `foss-design-cli/runtime/${project.framework() === 'astro' ? 'vanilla' : project.framework()}`,
    },
    { find: /^@system\//, replacement: `${toPosix(paths.system)}/` },
  ]
  for (const [key, target] of Object.entries(project.config().config.alias ?? {})) {
    const replacement = toPosix(path.resolve(paths.root, target))
    list.push(
      key.endsWith('/')
        ? { find: new RegExp(`^${escapeRegExp(key)}`), replacement: `${replacement.replace(/\/$/, '')}/` }
        : { find: new RegExp(`^${escapeRegExp(key)}(?=/|$)`), replacement },
    )
  }
  return list
}

/**
 * Files a package install rewrites: lockfiles, and the markers package managers leave in
 * `node_modules` (which Vite itself looks for, from `.design` up, finding only the nearest).
 */
const INSTALL_FILES = [
  'package.json',
  'pnpm-lock.yaml',
  'package-lock.json',
  'npm-shrinkwrap.json',
  'yarn.lock',
  'bun.lock',
  'bun.lockb',
  '.pnp.cjs',
  'node_modules/.pnpm/lock.yaml',
  'node_modules/.modules.yaml',
  'node_modules/.package-lock.json',
  'node_modules/.yarn-state.yml',
  'node_modules/.yarn-integrity',
]

/**
 * The app's installed packages as of now, cheaply: size and time of every install file from the
 * project (and design.json `app`) up to the file system root. It changes with every install.
 */
export function installStamp(paths: DesignPaths, appDir: string | null): string {
  const seen = new Set<string>()
  const parts: string[] = []
  for (const start of appDir ? [paths.root, appDir] : [paths.root]) {
    for (let dir = path.resolve(start); ; dir = path.dirname(dir)) {
      for (const name of INSTALL_FILES) {
        const file = path.join(dir, name)
        if (seen.has(file)) continue
        seen.add(file)
        try {
          const stat = fs.statSync(file)
          parts.push(`${file}:${stat.size}:${stat.mtimeMs}`)
        } catch {}
      }
      if (path.dirname(dir) === dir) break
    }
  }
  return createHash('sha256').update(parts.join('\n')).digest('hex').slice(0, 16)
}

/**
 * Drop the pre-bundled deps when the runtime, the app package or the app's installed packages
 * changed since they were built. Vite keys that cache on the nearest install marker and the config
 * only, while the runtime and the app come in through links: a new foss-design, another design.json
 * `app` or an install it did not see would keep the old copies, restart or not.
 */
export function dropStaleDepCache(paths: DesignPaths, appDir: string | null = null) {
  const dir = path.join(paths.cache, 'vite')
  const stamp = path.join(paths.cache, 'vite-runtime')
  let runtime = ''
  try {
    const hash = createHash('sha256')
    const dir = path.dirname(PKG.runtime)
    for (const name of fs.readdirSync(dir).sort()) hash.update(name).update(fs.readFileSync(path.join(dir, name)))
    runtime = hash.digest('hex')
  } catch {}
  if (appDir) runtime += ` ${appDir}`
  runtime += ` ${installStamp(paths, appDir)}`
  let seen = ''
  try {
    seen = fs.readFileSync(stamp, 'utf8')
  } catch {}
  if (seen === runtime) return
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(paths.cache, { recursive: true })
  fs.writeFileSync(stamp, runtime)
}

const VITE_CONFIGS = [
  'vite.config.ts',
  'vite.config.mts',
  'vite.config.js',
  'vite.config.mjs',
  'vite.config.cts',
  'vite.config.cjs',
]
/** Tailwind's plugin: foss-design adds it itself when the project uses Tailwind. */
const TAILWIND_PLUGIN = /^@tailwindcss\/vite/

/** The app's Vite config: in design.json `app`, else in the project root. */
export function appViteConfig(project: DesignProject): string | null {
  for (const dir of [project.appDir(), project.paths.root]) {
    if (!dir) continue
    for (const name of VITE_CONFIGS) if (fs.existsSync(path.join(dir, name))) return path.join(dir, name)
  }
  return null
}

async function flatten(list: PluginOption[] | undefined, out: Plugin[] = []): Promise<Plugin[]> {
  for (const option of list ?? []) {
    const value = await option
    if (Array.isArray(value)) await flatten(value, out)
    else if (value && typeof value === 'object' && 'name' in value) out.push(value as Plugin)
  }
  return out
}

/**
 * The compiler plugin of each framework that needs one: the package, how to make it when the app's
 * Vite config has none, the names its plugins go by, and packages that bring it along (a SvelteKit
 * app has `@sveltejs/vite-plugin-svelte` through `@sveltejs/kit`).
 */
interface FrameworkPlugin {
  pkg: string
  names: RegExp
  /** Plugins of the package left out: Preact's prerender belongs to the app's own build. */
  skip?: RegExp
  via?: string[]
  make(module: Record<string, unknown>, project: DesignProject): PluginOption
}

const call = (module: Record<string, unknown>, name: string, ...args: unknown[]): PluginOption => {
  const factory = (module[name] ?? module.default) as ((...a: unknown[]) => PluginOption) | undefined
  if (typeof factory !== 'function') throw new Error(`exports no ${name === 'default' ? 'default plugin' : name}()`)
  return factory(...args)
}

const firstFile = (dir: string, names: string[]) =>
  names.map((name) => path.join(dir, name)).find((file) => fs.existsSync(file))

/** A tsconfig file as TypeScript reads it: comments and trailing commas allowed. */
function readTsconfig(file: string): { extends?: unknown; compilerOptions?: Record<string, unknown> } {
  const text = fs
    .readFileSync(file, 'utf8')
    .replace(/("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (_match, string) => string ?? '')
    .replace(/,(\s*[}\]])/g, '$1')
  return JSON.parse(text)
}

/**
 * The `paths` a tsconfig (or the relative tsconfig it extends) maps, made absolute: the generated
 * tsconfig sets `paths` of its own, which would otherwise drop the app's.
 */
function inheritedPaths(file: string): Record<string, string[]> {
  for (let current: string | null = file, depth = 0; current && depth < 8; depth++) {
    let config: ReturnType<typeof readTsconfig>
    try {
      config = readTsconfig(current)
    } catch {
      return {}
    }
    const options = config.compilerOptions ?? {}
    const mapped = options.paths as Record<string, string[]> | undefined
    if (mapped) {
      const base = path.resolve(path.dirname(current), (options.baseUrl as string | undefined) ?? '.')
      return Object.fromEntries(
        Object.entries(mapped).map(([key, targets]) => [
          key,
          targets.map((target) => toPosix(path.resolve(base, target))),
        ]),
      )
    }
    const parent = typeof config.extends === 'string' && config.extends.startsWith('.') ? config.extends : null
    current = parent ? path.resolve(path.dirname(current), parent.endsWith('.json') ? parent : `${parent}.json`) : null
  }
  return {}
}

/**
 * The tsconfig the Angular compiler gets: the app's own, with screens and specimens in the program
 * and the aliases they import mapped. A component the compiler cannot resolve (an `@system/…`
 * import in `imports: […]`) is left uncompiled and fails in the browser.
 */
function angularTsconfig(project: DesignProject): string {
  const { paths } = project
  const base = firstFile(project.appDir() ?? paths.root, ['tsconfig.app.json', 'tsconfig.json'])
  const runtime = toPosix(path.join(PKG.root, 'dist', 'types', 'runtime'))
  const mapped: Record<string, string[]> = {
    ...(base ? inheritedPaths(base) : {}),
    '@system/*': [`${toPosix(paths.system)}/*`],
    '@design/runtime': [`${runtime}/angular.d.ts`],
    '@design/runtime/core': [`${runtime}/index.d.ts`],
    '@design/runtime/*': [`${runtime}/*.d.ts`],
  }
  for (const [key, target] of Object.entries(project.config().config.alias ?? {})) {
    const resolved = toPosix(path.resolve(paths.root, target)).replace(/\/$/, '')
    if (key.endsWith('/')) mapped[`${key}*`] = [`${resolved}/*`]
    else {
      mapped[key] = [resolved]
      mapped[`${key}/*`] = [`${resolved}/*`]
    }
  }
  const design = toPosix(paths.design)
  const config = {
    ...(base ? { extends: toPosix(base) } : {}),
    compilerOptions: {
      ...(base
        ? {}
        : {
            target: 'ES2022',
            module: 'ES2022',
            moduleResolution: 'bundler',
            skipLibCheck: true,
            lib: ['ES2022', 'dom'],
          }),
      paths: mapped,
    },
    include: [`${design}/**/*.ts`],
    exclude: [`${design}/.cache/**`, `${design}/node_modules/**`],
  }
  const file = path.join(paths.cache, 'tsconfig.angular.json')
  fs.mkdirSync(paths.cache, { recursive: true })
  const text = `${JSON.stringify(config, null, 2)}\n`
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) fs.writeFileSync(file, text)
  return file
}

const FRAMEWORK_PLUGINS: Partial<Record<Framework, FrameworkPlugin>> = {
  react: {
    pkg: '@vitejs/plugin-react',
    names: /^vite:react/,
    via: ['@astrojs/react'],
    make: (module) => call(module, 'default'),
  },
  preact: {
    pkg: '@preact/preset-vite',
    names: /^(?:preact:|prefresh)/,
    skip: /prerender/,
    via: ['@astrojs/preact'],
    make: (module) => call(module, 'default', { prerender: { enabled: false } }),
  },
  solid: {
    pkg: 'vite-plugin-solid',
    names: /^solid/,
    via: ['@solidjs/start', '@astrojs/solid-js'],
    make: (module) => call(module, 'default'),
  },
  vue: {
    pkg: '@vitejs/plugin-vue',
    names: /^vite:vue/,
    via: ['nuxt', '@nuxt/vite-builder', '@astrojs/vue'],
    make: (module) => call(module, 'default'),
  },
  svelte: {
    pkg: '@sveltejs/vite-plugin-svelte',
    names: /^vite-plugin-svelte/,
    via: ['@sveltejs/kit', '@astrojs/svelte'],
    make: (module, project) => {
      const dirs = project.packageDirs()
      const configFile = dirs
        .map((dir) => firstFile(dir, ['svelte.config.js', 'svelte.config.mjs', 'svelte.config.ts']))
        .find(Boolean)
      return call(module, 'svelte', { configFile: configFile ?? false })
    },
  },
  angular: {
    pkg: '@analogjs/vite-plugin-angular',
    names: /^@analogjs\/vite-plugin-angular/,
    make: (module, project) =>
      call(module, 'default', {
        tsconfig: angularTsconfig(project),
        workspaceRoot: project.appDir() ?? project.paths.root,
        include: [`${toPosix(project.paths.design)}/**/*.ts`],
      }),
  },
}

/** Where the project has a package: the app, the project, then inside the packages that bring it (`via`). */
export function projectPackageDir(project: DesignProject, pkg: string, via: string[] = []): string | null {
  for (const dir of project.packageDirs()) {
    const found = findPackageDir(dir, pkg)
    if (found) return found
    for (const parent of via) {
      const outer = findPackageDir(dir, parent)
      const inner = outer ? findPackageDir(fs.realpathSync(outer), pkg) : null
      if (inner) return inner
    }
  }
  return null
}

/** Where a framework's compiler plugin loads from: the project, then this CLI. */
function packageDir(project: DesignProject, plugin: FrameworkPlugin): string | null {
  return projectPackageDir(project, plugin.pkg, plugin.via) ?? findPackageDir(PKG.root, plugin.pkg)
}

/** Import a package from its folder, by its `exports` (import condition), `module` or `main`. */
export async function importPackage(dir: string): Promise<Record<string, unknown>> {
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'))
  const pick = (value: unknown): string | null => {
    if (typeof value === 'string') return value
    if (!value || typeof value !== 'object') return null
    const conditions = value as Record<string, unknown>
    for (const key of ['.', 'import', 'node', 'default', 'require'])
      if (key in conditions) {
        const found = pick(conditions[key])
        if (found) return found
      }
    return null
  }
  const entry = pick(manifest.exports) ?? manifest.module ?? manifest.main ?? 'index.js'
  return (await import(pathToFileURL(path.join(dir, entry)).href)) as Record<string, unknown>
}

/** The frameworks the project's screens are written in, the project's own always among them. */
export function usedFrameworks(project: DesignProject): Framework[] {
  const used = new Set<Framework>([project.framework()])
  for (const source of project.sources()) {
    const framework = project.screenFramework(source)
    if (framework !== 'html') used.add(framework)
  }
  return [...used]
}

/** What to install for a framework's screens to render. */
const INSTALL: Partial<Record<Framework, string[]>> = {
  react: ['react', 'react-dom'],
  preact: ['preact'],
  solid: ['solid-js'],
  vue: ['vue'],
  svelte: ['svelte'],
  angular: ['@angular/core', '@angular/common', '@angular/compiler', '@angular/platform-browser'],
  astro: ['astro'],
}

/** A problem when the project lacks the framework its screens are written in; null when it has it. */
function missingFramework(project: DesignProject, framework: Framework): string | null {
  const needed = INSTALL[framework]
  if (!needed) return null
  const absent = needed.filter((pkg) => !projectPackageDir(project, pkg))
  if (!absent.length) return null
  const files = project
    .sources()
    .filter((source) => source.file && project.screenFramework(source) === framework)
    .map((source) => path.relative(project.paths.root, source.file))
  const which = files.length
    ? ` (${files.slice(0, 3).join(', ')}${files.length > 3 ? `, ${files.length - 3} more` : ''})`
    : ''
  return `${framework} screens${which} need ${absent.join(', ')}, which the project does not have installed: npm i ${absent.join(' ')}`
}

const loadedConfigs = new Map<string, Promise<Plugin[]>>()

/** The plugins of the app's Vite config, loaded as the app's dev server or build would load it. */
async function appConfigPlugins(file: string, command: 'serve' | 'build'): Promise<Plugin[]> {
  const key = `${command}:${file}`
  let loading = loadedConfigs.get(key)
  if (!loading) {
    loading = loadConfigFromFile(
      { command, mode: command === 'serve' ? 'development' : 'production', isSsrBuild: false, isPreview: false },
      file,
      path.dirname(file),
      'silent',
    ).then((loaded) => flatten(loaded?.config.plugins))
    loadedConfigs.set(key, loading)
    loading.catch(() => loadedConfigs.delete(key))
  }
  return loading
}

/**
 * The plugins screens get. Each framework the screens use gets its compiler plugin as the app runs
 * it (from the app's Vite config, with the app's options), else the package's own defaults from
 * the project's `node_modules`. foss-design brings only React's and Vue's, for apps that build
 * without Vite (Next.js, Nuxt); the framework itself always comes from the project.
 *
 * design.json `vitePlugins` adds plugins of the app's Vite config by name: `vite-plugin-svgr` for
 * `*.svg?react`, say. A name also takes a plugin's parts (`name:…`). Screens are pulled code, and
 * design.json with them: it only picks among plugins the app already runs, and never names code to
 * load itself. Names that match nothing come back as problems, with what the config has.
 */
export async function appPlugins(
  project: DesignProject,
  command: 'serve' | 'build',
): Promise<{ plugins: Plugin[]; problems: string[] }> {
  const plugins: Plugin[] = []
  const problems: string[] = []
  const file = appViteConfig(project)
  const where = file ? path.relative(project.paths.root, file) : ''
  let all: Plugin[] | null = null
  if (file) {
    try {
      all = await appConfigPlugins(file, command)
    } catch (error) {
      problems.push(`${where} did not load: ${(error as Error).message}`)
    }
  }

  for (const framework of usedFrameworks(project)) {
    const missing = missingFramework(project, framework)
    if (missing) problems.push(missing)
    const spec = FRAMEWORK_PLUGINS[framework]
    if (!spec) continue
    const fromApp = (all ?? []).filter((plugin) => spec.names.test(plugin.name) && !spec.skip?.test(plugin.name))
    if (fromApp.length) {
      plugins.push(...fromApp)
      continue
    }
    const dir = packageDir(project, spec)
    if (!dir) {
      problems.push(
        `${framework} screens need ${spec.pkg}, which the project does not have: install it as a dev dependency (npm i -D ${spec.pkg})`,
      )
      continue
    }
    try {
      plugins.push(...(await flatten([spec.make(await importPackage(dir), project)])))
    } catch (error) {
      problems.push(`${spec.pkg} did not load: ${(error as Error).message}`)
    }
  }

  const wanted = project.config().config.vitePlugins ?? []
  if (!wanted.length) return { plugins, problems }
  if (!file) {
    problems.push(
      `design.json vitePlugins: no vite.config.* in ${project.appDir() ? 'the app package or ' : ''}the project root to take them from`,
    )
    return { plugins, problems }
  }
  for (const name of wanted) {
    const framework = Object.values(FRAMEWORK_PLUGINS).find((spec) => spec.names.test(name))
    if (framework || TAILWIND_PLUGIN.test(name)) {
      problems.push(
        `design.json vitePlugins: "${name}" comes in by itself (${framework ? "the framework's compiler, from the app's config" : 'Tailwind, when the project uses it'})`,
      )
      continue
    }
    const found = (all ?? []).filter((plugin) => plugin.name === name || plugin.name.startsWith(`${name}:`))
    if (found.length) plugins.push(...found)
    else
      problems.push(
        `design.json vitePlugins: no "${name}" in ${where}; it has ${(all ?? []).map((plugin) => plugin.name).join(', ') || 'no plugins'}`,
      )
  }
  return { plugins, problems }
}

/**
 * The framework packages screens import and the runtime adapters mount with. Each resolves from
 * `.design` (and so the project), one copy for screens, adapters and project components.
 */
const FRAMEWORK_RUNTIME = [
  'react',
  'react-dom',
  'preact',
  'solid-js',
  'vue',
  'svelte',
  '@angular/core',
  '@angular/common',
  '@angular/platform-browser',
]

/** Entry points the adapters import, pre-bundled up front so the first frame does not trigger another round. */
const PREBUNDLE: Partial<Record<Framework, string[]>> = {
  react: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'react/jsx-dev-runtime'],
  preact: ['preact', 'preact/hooks', 'preact/jsx-runtime'],
  vue: ['vue'],
  angular: ['@angular/core', '@angular/common', '@angular/platform-browser'],
}

function prebundled(project: DesignProject): string[] {
  const out: string[] = []
  for (const framework of usedFrameworks(project))
    for (const name of PREBUNDLE[framework] ?? []) {
      const pkg = name.startsWith('@') ? name.split('/').slice(0, 2).join('/') : name.split('/')[0]!
      if (findPackageDir(project.paths.design, pkg)) out.push(name)
    }
  return out
}

/** What the dev server and the static build share; `extra` are the app's plugins from `appPlugins`. */
export function baseConfig(project: DesignProject, extra: Plugin[] = []): InlineConfig {
  const { paths } = project
  return {
    configFile: false,
    // The app's `.env`, `.env.local` and `.env.<mode>` files, as its own dev server and build read
    // them: screens get the same `import.meta.env.VITE_*` (a CDN host, a public API key). Only the
    // `VITE_` ones reach the browser, as in the app's build; a push bakes them into the cloud's copy.
    envDir: project.appDir() ?? paths.root,
    root: paths.design,
    cacheDir: path.join(paths.cache, 'vite'),
    // design.json `public`: served under the frames' base, so HTML and CSS paths such as `/logo.png` resolve.
    publicDir: project.publicDir() ?? false,
    logLevel: 'warn',
    clearScreen: false,
    resolve: {
      alias: aliases(project),
      // One copy of the framework for screens, the runtime adapter and project components: the project's.
      dedupe: FRAMEWORK_RUNTIME,
    },
    optimizeDeps: {
      // The runtime is served as it is, so its adapter imports the very framework copy screens get.
      exclude: ['foss-design-cli'],
      include: [...prebundled(project), 'foss-design-cli > modern-screenshot'],
    },
    // No PostCSS config is looked up (Vite would search from `.design` upward and load it in Node):
    // screens get Tailwind from the plugin, and the app's own config is for the app's build.
    css: { postcss: {} },
    // Pulled code runs in the browser only: the guard refuses stylesheets that would load code from
    // `.design` in Node (Tailwind's `@plugin` and `@config`), before Tailwind reads them. Tailwind
    // only for projects that use it: the others get the tokens as CSS variables.
    plugins: [designCodeGuard(paths.design), ...extra, ...(project.tailwind() ? [tailwindcss()] : [])],
  }
}
