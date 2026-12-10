import fs from 'node:fs'
import path from 'node:path'
import type { Issue, ProjectInfo } from '../shared/types'
import { listCanvasIds, loadCanvas, type ResolvedCanvas, summarize } from './canvas'
import { declaredPackages, detectFramework, type Framework, screenFramework } from './framework'
import { iconFile, iconProblem } from './icon'
import { type DesignPaths, isInside, packageVersion, relToDesign, relToRoot } from './paths'
import { publicFiles } from './public'
import { type DesignConfig, DesignConfigSchema, describeZodError } from './schema'
import type { ScreenSource, SnapshotLookup, UrlScheme } from './sources'
import { loadSystem, type ResolvedSystem, SYSTEM_CANVAS, summarizeSystem } from './system'

/** Why design.json `public` cannot be used, or null. Its files get pushed, so it stays inside the project. */
function publicProblem(root: string, value: string): string | null {
  const dir = path.resolve(root, value)
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return `no folder "${value}"`
  const real = fs.realpathSync(dir)
  const realRoot = fs.realpathSync(root)
  if (real === realRoot || !isInside(realRoot, real)) return `"${value}" is not a folder inside the project`
  return null
}

/** The `.design` folder, loaded lazily and cached until a file changes. */
export class DesignProject {
  private configCache: { config: DesignConfig; issues: Issue[] } | null = null
  private systemCache: ResolvedSystem | null | undefined
  private canvasCache = new Map<string, ResolvedCanvas>()
  private publicCache: { list: string[]; set: Set<string> } | null = null

  constructor(
    readonly paths: DesignPaths,
    readonly urls: UrlScheme,
    readonly snapshots: SnapshotLookup | null = null,
  ) {}

  config(): { config: DesignConfig; issues: Issue[] } {
    if (this.configCache) return this.configCache
    const issues: Issue[] = []
    let config: DesignConfig = {}
    const file = this.paths.config
    if (fs.existsSync(file)) {
      try {
        const parsed = DesignConfigSchema.safeParse(JSON.parse(fs.readFileSync(file, 'utf8')))
        if (parsed.success) config = parsed.data
        else
          for (const issue of describeZodError(parsed.error))
            issues.push({ severity: 'error', file: relToRoot(this.paths, file), message: issue.message, at: issue.at })
      } catch (error) {
        issues.push({
          severity: 'error',
          file: relToRoot(this.paths, file),
          message: `invalid JSON: ${(error as Error).message}`,
        })
      }
    }
    if (config.app !== undefined) {
      const dir = path.resolve(this.paths.root, config.app)
      const problem = !fs.existsSync(path.join(dir, 'node_modules'))
        ? `no node_modules in "${config.app}"; install the app's dependencies there`
        : isInside(this.paths.root, dir)
          ? null
          : `"${config.app}" is not a folder inside the project`
      if (problem) {
        issues.push({ severity: 'error', file: relToRoot(this.paths, file), at: 'app', message: problem })
        config = { ...config, app: undefined }
      }
    }
    if (config.public !== undefined) {
      const problem = publicProblem(this.paths.root, config.public)
      if (problem) {
        issues.push({ severity: 'error', file: relToRoot(this.paths, file), at: 'public', message: problem })
        config = { ...config, public: undefined }
      }
    }
    this.configCache = { config, issues }
    return this.configCache
  }

  /** The app package from design.json `app`, when it is usable. */
  appDir(): string | null {
    const configured = this.config().config.app
    return configured === undefined ? null : path.resolve(this.paths.root, configured)
  }

  /** The folders whose `package.json` say what the screens may use: the app's (design.json `app`) and the project root's. */
  packageDirs(): string[] {
    const app = this.appDir()
    return app ? [app, this.paths.root] : [this.paths.root]
  }

  /** Every package the project and the app declare. */
  declared(): Set<string> {
    return new Set(this.packageDirs().flatMap((dir) => [...declaredPackages(dir)]))
  }

  /** The project's UI framework: design.json `framework`, else what its `package.json` points to. */
  framework(): Framework {
    return this.config().config.framework ?? detectFramework(this.packageDirs())
  }

  /** The framework that renders a screen, or 'html' for an HTML page. */
  screenFramework(source: ScreenSource): Framework | 'html' {
    if (source.format === 'html') return 'html'
    return screenFramework(source.file, this.framework(), this.declared()) ?? 'vanilla'
  }

  /** Whether screens get Tailwind: design.json `tailwind`, else whether the project uses Tailwind. */
  tailwind(): boolean {
    const configured = this.config().config.tailwind
    if (configured !== undefined) return configured
    const declared = this.declared()
    return declared.has('tailwindcss') || declared.has('@tailwindcss/vite') || declared.has('@tailwindcss/postcss')
  }

  /** The public folder from design.json, when it is a folder inside the project. */
  publicDir(): string | null {
    const configured = this.config().config.public
    return configured === undefined ? null : path.resolve(this.paths.root, configured)
  }

  /** The public folder's files, relative to it; `invalidatePublic` when they change. */
  publicFiles(): string[] {
    if (!this.publicCache) {
      const dir = this.publicDir()
      const list = dir ? publicFiles(dir) : []
      this.publicCache = { list, set: new Set(list) }
    }
    return this.publicCache.list
  }

  /** Whether `rel` is a file the public folder serves (dot-files and links out of it are not). */
  isPublicFile(rel: string): boolean {
    this.publicFiles()
    return this.publicCache?.set.has(rel) ?? false
  }

  name(): string {
    // A linked project goes by its cloud name, as of the last sync.
    try {
      const linked = JSON.parse(fs.readFileSync(path.join(this.paths.design, 'cloud.json'), 'utf8')).name
      if (typeof linked === 'string' && linked) return linked
    } catch {}
    const configured = this.config().config.name
    if (configured) return configured
    try {
      const manifest = JSON.parse(fs.readFileSync(path.join(this.paths.root, 'package.json'), 'utf8'))
      if (typeof manifest.name === 'string' && manifest.name) return manifest.name
    } catch {}
    return path.basename(this.paths.root)
  }

  system(): ResolvedSystem | null {
    if (this.systemCache === undefined) this.systemCache = loadSystem(this.paths, this.urls)
    return this.systemCache
  }

  canvasIds(): string[] {
    return listCanvasIds(this.paths)
  }

  canvas(id: string): ResolvedCanvas | null {
    const cached = this.canvasCache.get(id)
    if (cached) return cached
    if (!fs.existsSync(path.join(this.paths.canvases, id))) return null
    const canvas = loadCanvas(this.paths, id, this.urls, this.snapshots)
    this.canvasCache.set(id, canvas)
    return canvas
  }

  canvases(): ResolvedCanvas[] {
    return this.canvasIds()
      .map((id) => this.canvas(id))
      .filter((canvas): canvas is ResolvedCanvas => canvas !== null)
  }

  /** Every frame the server can render. */
  sources(): ScreenSource[] {
    return [...(this.system()?.specimens ?? []), ...this.canvases().flatMap((canvas) => canvas.screens)]
  }

  source(canvasId: string, id: string): ScreenSource | null {
    const list = canvasId === SYSTEM_CANVAS ? (this.system()?.specimens ?? []) : (this.canvas(canvasId)?.screens ?? [])
    return list.find((source) => source.id === id) ?? null
  }

  info(isStatic: boolean): ProjectInfo {
    const system = this.system()
    return {
      name: this.name(),
      root: isStatic ? '' : this.paths.root,
      static: isStatic,
      version: packageVersion(),
      system: system ? summarizeSystem(system) : null,
      canvases: this.canvases().map(summarize),
      issues: this.config().issues,
      icon: this.iconUrl(),
    }
  }

  /** The icon's URL, with its change time so a new icon is fetched anew. */
  iconUrl(): string | null {
    const file = iconFile(this.paths)
    if (!file) return null
    return `${this.urls.file(relToDesign(this.paths, file))}?v=${Math.round(fs.statSync(file).mtimeMs)}`
  }

  private iconIssues(): Issue[] {
    const file = iconFile(this.paths)
    const problem = file ? iconProblem(fs.readFileSync(file), path.extname(file).slice(1)) : null
    return problem ? [{ severity: 'error', file: relToRoot(this.paths, file!), message: problem }] : []
  }

  /** Every problem in the project, for `design check`. */
  issues(): Issue[] {
    return [
      ...this.config().issues,
      ...this.iconIssues(),
      ...(this.system()?.doc.issues ?? []),
      ...this.canvases().flatMap((canvas) => canvas.doc.issues),
    ]
  }

  invalidateConfig() {
    this.configCache = null
    this.publicCache = null
  }

  invalidatePublic() {
    this.publicCache = null
  }

  invalidateSystem() {
    this.systemCache = undefined
  }

  invalidateCanvas(id?: string) {
    if (id) this.canvasCache.delete(id)
    else this.canvasCache.clear()
  }

  invalidateAll() {
    this.invalidateConfig()
    this.invalidateSystem()
    this.invalidateCanvas()
  }
}
