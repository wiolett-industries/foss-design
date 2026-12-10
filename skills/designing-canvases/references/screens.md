# Screens and runtime

Every screen renders in its own frame, served by the local dev server (Vite) with hot reload. A screen is written in the **project's own framework** and rendered with the project's own copy of it: foss-design ships no UI framework, no icon set and no component library. A screen is a **module screen** (a component file) or an **HTML screen** (`.html`, `.htm`).

## Which framework renders a screen

The project's framework is what its `package.json` (or the app's, see `app` below) depends on: Astro, Angular, Svelte (SvelteKit), Vue (Nuxt), Solid, Preact or React (Next.js), checked in that order, so an Astro site with React islands is an Astro project. A project with none of them is `vanilla`. Set `"framework"` in `.design/design.json` when the guess is wrong.

| Screen file | Rendered by |
| --- | --- |
| `.vue` | Vue |
| `.svelte` | Svelte 5 |
| `.astro` | Astro, on the server: the project's own Astro with its `astro.config` and integrations |
| `.tsx`, `.jsx` | The project's JSX framework (React, Preact or Solid); in a Vue, Svelte or Astro project that also has one of them, that one; else React |
| `.ts`, `.js`, `.mjs` | An Angular component in an Angular project, a component in a React, Preact or Solid project, else a vanilla render function |
| `.html`, `.htm` | The browser, as a page |

Write screens in the framework the project uses, with its conventions and its components. A screen in another framework works when the project has that framework installed; `design check` names what is missing (`vue screens need vue, which the project does not have installed: npm i vue`). The compiler plugin comes from the app's `vite.config.*` with the app's options (`@vitejs/plugin-vue`, `@sveltejs/vite-plugin-svelte`, `vite-plugin-solid`, `@preact/preset-vite`, `@vitejs/plugin-react`), else from the project's `node_modules`; Angular needs `@analogjs/vite-plugin-angular` as a dev dependency.

## Module screens

The default export is the screen; without one, the first exported function (or class) is used. `props` from `canvas.json` arrive as the component's props (inputs for Angular). A crash shows its message and stack in the frame and is reported by `design check --render`.

**React** (the same for Preact and Solid, with their own hooks):

```tsx
import { useState } from 'react'
import { Button } from '@system/components/button'

export default function SignUp({ error }: { error?: string }) {
  const [email, setEmail] = useState('')
  return (
    <form
      className="sign-up"
      onSubmit={(event) => {
        event.preventDefault()
        history.pushState(null, '', '/verify')
      }}
    >
      <h1>Create your account</h1>
      <input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.com" />
      {error ? <p className="error">{error}</p> : null}
      <Button kind="primary" type="submit">Continue</Button>
    </form>
  )
}
```

**Vue**: a single-file component; props through `defineProps`.

```vue
<script setup lang="ts">
import { ref } from 'vue'
import Button from '@system/components/Button.vue'

defineProps<{ error?: string }>()
const email = ref('')
const next = () => history.pushState(null, '', '/verify')
</script>

<template>
  <form class="sign-up" @submit.prevent="next">
    <h1>Create your account</h1>
    <input v-model="email" placeholder="you@company.com" />
    <p v-if="error" class="error">{{ error }}</p>
    <Button kind="primary" type="submit">Continue</Button>
  </form>
</template>
```

**Svelte**: a Svelte 5 component; props through `$props()`.

**Angular**: a standalone component class as the default export; `canvas.json` props set its `input()`s. Screens run zoneless, so keep state in signals.

```ts
import { Component, input, signal } from '@angular/core'
import { Button } from '@system/components/button'

@Component({
  selector: 'app-sign-up',
  imports: [Button],
  template: `
    <h1>Create your account</h1>
    <input [value]="email()" (input)="email.set($any($event.target).value)" />
    @if (error()) { <p class="error">{{ error() }}</p> }
    <ui-button kind="primary">Continue</ui-button>
  `,
})
export default class SignUp {
  readonly error = input<string>()
  readonly email = signal('')
}
```

**Astro**: an `.astro` component, rendered on the server like a page of the site, with `Astro.props` from `canvas.json`. Its `<script>` and `<style>` tags, its islands (`client:load` components of the site's integrations) and the site's `public` folder work as in the site. A screen without `<html>` is put in a page; one with it is the page.

**Vanilla** (a project without a framework): a render function that builds its own DOM; what it returns, if a function, runs when the frame goes.

```ts
import { currentTheme, subscribeTheme } from '@design/runtime'

export default function signUp(host: HTMLElement, props: { error?: string }) {
  host.innerHTML = `<form class="sign-up"><h1>Create your account</h1><input placeholder="you@company.com"></form>`
  return subscribeTheme(() => host.classList.toggle('dark', currentTheme() === 'dark'))
}
```

Keep a screen self-contained. Split big screens into local modules next to them (`screens/checkout/Summary.vue`) and import them relatively. Hot reload keeps state where the framework's own HMR does (React Fast Refresh, Vue and Svelte HMR).

## What screens can import

| Import | Resolves to |
| --- | --- |
| The framework (`react`, `vue`, `svelte`, `@angular/core`, …) | The project's copy, one for screens, the runtime adapter and project components. foss-design brings none. |
| Anything else in the project's `node_modules` | As usual: packages resolve by walking up from `.design`. Icons, animation libraries and UI kits are the project's own: a screen uses the icon package the app uses, and draws an inline `<svg>` when the app has none. In a monorepo whose app keeps its packages in its own folder (`packages/web/node_modules`), set `"app": "packages/web"` in `.design/design.json`: screens then import everything the app has. That includes `foss-design` itself when the app uses its kit (`foss-design/viewer`): screens get the app's version, while the runtime stays the CLI's. Run `design preview --restart` after changing it. After the app's packages are installed again, a running preview restarts by itself at the next `design` command that uses it (its pre-bundled copies go too). |
| `@system/...` | `.design/system/...`, for example `@system/components/button`. |
| `@design/runtime` | The runtime API below, for the project's framework; `@design/runtime/vue` (`react`, `svelte`, …) names another, `@design/runtime/core` is the framework-free part. |
| Aliases from `.design/design.json` | `{ "alias": { "@/": "src/", "@app": "src" } }`, paths relative to the project root. Lets screens import real project components. Run `design preview --restart` after changing it. |
| Relative paths | Other files in `.design`: shared modules, JSON fixtures, images (`import hero from './assets/hero.png'`). |

In a project with Tailwind, when screens import project components that style themselves with Tailwind classes, add their folders to `sources` in `.design/design.json` (`{ "sources": ["src/components"] }`) so those classes are generated. With the app's own stylesheet as the system stylesheet this is not needed: the app's folder is scanned as in the app's build (see the design system format). Files added while the viewer runs are picked up at once, in `.design` and in those folders.

Screens read the app's environment as the app does: the `.env`, `.env.local` and `.env.<mode>` files of the app (the `app` folder, else the project root) give them `import.meta.env.VITE_*` (a CDN host, a public key). Only `VITE_` variables reach the browser, as in the app's build; `design push` builds them into the cloud's copy, so keep secrets out of `VITE_` names as the app has to anyway. Run `design preview --restart` after changing those files. No wrapper script is needed to pass them in.

When screens need a Vite plugin the app uses (`import Logo from './logo.svg?react'` needs `vite-plugin-svgr`), name it in `vitePlugins` in `.design/design.json`: `{ "vitePlugins": ["vite-plugin-svgr"] }`. The plugin is taken, with its options, from the app's own `vite.config.*` (in the `app` folder, else the project root), which foss-design loads for it; `design.json` only picks among the plugins the app already runs, since it comes with pulled code. The name is the plugin's `name` (a plugin made of parts, `name:…`, comes whole); `design check` lists the config's plugins when one is not there. The framework's compiler plugin and Tailwind come in by themselves and are not named. Run `design preview --restart` after changing it.

When the app loads files from its public folder by root path (`<img src="/logo.png">`, `fetch('/config.json')`), point `public` in `.design/design.json` at that folder (`{ "public": "public" }`, relative to the project root) and run `design preview --restart`. Screens then load those paths as the app does, locally and in the cloud; dot-files and `node_modules` in the folder are left out. `design push` uploads the folder's files with every canvas it builds, so they count toward the cloud storage like the rest of the canvas (a file shared by several canvases counts once). A push rebuilds only the canvases that changed; after changing files in the public folder alone, `design push system` rebuilds and uploads every canvas with them.

In foss-design Cloud, `design push` builds the screens on this machine and uploads the result, so aliased project components show in the cloud as they do locally. A collaborator who pulls the canvas needs the same repository to preview it locally.

## Styles

Unless the canvas or the item sets `"system": false`, every screen gets the design system's stylesheet:

- **Without Tailwind** (the project does not depend on `tailwindcss`): the tokens from `.design/system/tokens.css` as CSS variables and nothing else. Style screens the way the project styles its app: their own CSS files (`import './checkout.css'`), `<style>` blocks of Vue, Svelte and Astro components, CSS modules, the app's CSS-in-JS. Use the tokens through `var(--accent)`, `var(--radius-control)`.
- **With Tailwind** (the project depends on Tailwind v4; `"tailwind": true` or `false` in `.design/design.json` decides it instead): Tailwind generated from every file in `.design` (and the `sources` folders), with the tokens as utilities (`bg-surface`, `text-ink`, `rounded-control`, `text-body`) and a `dark:` variant bound to the viewer's theme toggle. Arbitrary values (`w-[372px]`) work.

Either way the viewer sets `data-theme` (and `data-mode`, `data-color-scheme`), the `dark` class (and `theme-dark`) and `color-scheme` on `<html>`, and in a frame `prefers-color-scheme` answers by the toggle too, in stylesheets and in `matchMedia`: a dark mode that follows the system switches with the viewer.

If `system.json` names a custom `stylesheet`, that stylesheet replaces the default entry.

With `"system": false` nothing is injected: import your own CSS from the screen or style inline.

Code under `.design` runs in the browser only, since `design pull` brings in what teammates wrote. Astro screens are the exception: their frontmatter runs in Node, as the site's pages do, when a frame shows them or a build includes them; open pulled Astro canvases only from people whose code you would run. A stylesheet that would load code from `.design` in Node is refused with an error naming the file and the directive: Tailwind's `@plugin` and `@config` (and Less's `@plugin`, Stylus's `use()`) may name an installed package (`@plugin "@tailwindcss/typography"`) or a file in the app's own source, not a file in `.design`. No PostCSS config is loaded for screens either; Tailwind, when the project uses it, comes from foss-design itself.

## Theme

The viewer sets `data-theme="light"` or `data-theme="dark"` and the `dark` class on `<html>`, and `color-scheme` to match, before the first paint. Token values switch through `:root[data-theme="dark"]` in `tokens.css`; with Tailwind, `dark:` utilities work as expected. `useTheme()` gives the current theme for the rare case a component needs it in code. Pin a screen's theme with `"theme"` in `canvas.json`.

## Runtime API (`@design/runtime`)

```ts
import { holdReady, useTheme, useScreen } from '@design/runtime'
```

| Export | What it does |
| --- | --- |
| `useTheme()` | The theme the frame is shown in, `'light'` or `'dark'`, in the framework's own reactive form: a value that re-renders (React, Preact), an accessor (Solid), a readonly ref (Vue), a store (Svelte, also exported as `theme`: `{$theme}`), a signal (Angular). |
| `currentTheme()`, `subscribeTheme(listener)` | The same without a framework: the theme now, and a subscription that returns its unsubscribe. |
| `useScreen()`, `screenInfo()` | `{ canvas, id, props }`: where this frame sits and the props `canvas.json` gave it. |
| `holdReady(): () => void` | Keeps the frame from counting as ready until the returned function is called. |

Astro screens run their code on the server; their `<script>` tags can import `@design/runtime` (the framework-free part).

A frame is ready once it has painted: the viewer then shows it, `design check --render` and `design shot` look at it, and the viewer takes the snapshot the zoomed-out canvas and canvas cards show. A screen that takes longer (a whole app loading its data) or sets up its state after loading (opens a dialog, picks a tab) holds that moment until it is done. Call `holdReady()` while the screen loads, at the top of its module or in its first render, and call what it returns once the screen shows what it should:

```tsx
const release = holdReady()
try {
  const { startApp } = await import('./app') // the heavy part loads after the hold is taken
  await startApp(root)
  await openDialog()
} finally {
  release()
}
```

Take the hold first and load a whole app with `await import()` after it, so nothing slow runs before the frame knows to wait.

`design check --render` waits up to 20 seconds for the release and reports a hold never released. Until the frame is ready, `history.pushState` and `replaceState` stay in the frame: a screen can put the app at its route and open a dialog without the viewer moving to another screen. A hot reload that reloads the whole frame brings back the screen, not the address the app moved to. Once someone clicks or types in a frame, it takes no snapshot until it loads again, so the snapshot never shows a state a person or a test left behind. Clicks a screen makes itself (user-event opening a dialog) do not count.

`go()` was removed in 0.5: `design check` reports it as an error, in screens and in the scripts beside them, and `design push` refuses canvases that use it.

## Storage

Every frame of a canvas runs on one origin, so each gets storage of its own, set up before the screen's code runs: `localStorage` and `sessionStorage` live in memory and start empty on every load, and IndexedDB databases are kept apart per frame (an earlier load's databases are dropped). An app that caches in storage shows the state its own fixtures give it, whatever frames opened before. To start a screen with something stored (a dismissed banner, a saved preference), write it in the screen before the app reads it.

## Links between screens

Screens link like the app does, and never need anything design-specific for it:

- Give every screen that stands for a page of the app its URL as `route` in `canvas.json` (`"route": "/settings"`, patterns such as `/orders/:id`; see the canvas.json reference).
- Links are plain links: `<a href="/settings">`, the app's own `Link` components, nav items with `href`. Clicking one opens the screen whose route matches.
- Moves from code (after a form submits, a timer, a wizard step) go through the history API, as a router does: `history.pushState(null, '', '/verify')`, or the app router's `navigate('/verify')` when the screen has one.
- Interaction inside one screen (tabs, modals, filters, form steps) stays in the screen's own state.
- A destination with no screen is `href="#"`; do not invent paths.

The runtime keeps the frame on its screen whatever a link does: a link to another site opens in a new tab, `#section` links scroll, a path no route matches stays put with a note (and a warning in `design check --render`), and a router inside the screen keeps working for paths no other screen has.

Screens run in a normal browser page on `localhost`: they may call real APIs and load remote images and fonts. Everything else (the project's packages, the tokens, local assets) works offline. Prefer local sample data in screens so designs do not depend on a network or a running backend.

## Checks

- `design check <canvas> --render` (or `<canvas>/<screen>…`, or `<canvas> --page <id>`) loads the screens in headless Chrome and reports build errors, uncaught exceptions and console errors, plus `canvas.json` problems, `go()` calls, and links that lead to no screen (grouped by path, with the screens they appear in).
- `design shot <canvas>[/<screen>] [--theme dark] [--page <id>] [--overview]` writes PNGs and prints their paths. Read them to review the result.
- `design shot <canvas> --board [--page <id>]` shoots the idea boards drawn on, one PNG per group of sketches; `design shot <canvas>[/<screen>] --markup` the screens with the user's markup drawn over them. `design drawings [<canvas>]` lists both, with the text written on them. Those pictures are at most 1280 px on the long side; `--max <px>` or `--full` for more.
- The viewer's frames show Vite's error overlay for syntax and import errors while you edit.
