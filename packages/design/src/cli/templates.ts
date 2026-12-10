/**
 * Starter files for `design init`, `design system init` and `design new`, in the project's own
 * framework: a React app gets `.tsx`, a Vue app `.vue`, an Angular app a standalone component, a
 * project without a framework plain HTML. Styles are CSS files over the tokens, so the same
 * starter works with Tailwind and without it.
 */
import type { Framework } from '../core/framework'

const COLORS = `:root {
  /* @group Surfaces */
  /* Page background */
  --bg: #f4f5f7;
  /* Cards, panels and inputs */
  --surface: #ffffff;
  /* Hover fills and quiet areas */
  --soft: #eceef1;

  /* @group Text */
  --ink: #16181d;
  --ink-2: #3b4049;
  --muted: #6b7280;

  /* @group Lines */
  --rule: #dfe2e7;
  --rule-strong: #b8bec7;

  /* @group Accent */
  --accent: #2f5bea;
  --accent-ink: #ffffff;
  --accent-soft: #e6ecfd;

  /* @group Status */
  --ok: #1f7a4d;
  --ok-soft: #e3f3ea;
  --danger: #c0352b;
  --danger-soft: #fbe9e7;
`

const DARK = `:root[data-theme="dark"] {
  --bg: #111317;
  --surface: #181b20;
  --soft: #20242a;
  --ink: #e8eaed;
  --ink-2: #c4c8cf;
  --muted: #8b929c;
  --rule: #272b32;
  --rule-strong: #434952;
  --accent: #7c9bff;
  --accent-ink: #0b1020;
  --accent-soft: #1c2645;
  --ok: #5cc18d;
  --ok-soft: #16301f;
  --danger: #f07b70;
  --danger-soft: #3a1c19;
  color-scheme: dark;
}
`

const SCALE = `  --font-sans: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, monospace;

  /* Captions, table meta */
  --text-caption: 12px;
  --text-caption--line-height: 16px;
  /* Default reading size */
  --text-body: 14px;
  --text-body--line-height: 20px;
  --text-title: 20px;
  --text-title--line-height: 28px;
  --text-display: 32px;
  --text-display--line-height: 40px;

  /* Buttons and inputs */
  --radius-control: 6px;
  /* Cards and panels */
  --radius-card: 10px;

  /* Menus and popovers */
  --shadow-pop: 0 12px 32px rgb(16 24 40 / 0.14);
`

const BODY = `body {
  margin: 0;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--font-sans);
  font-size: var(--text-body);
  line-height: var(--text-body--line-height);
}
`

/** The tokens: utilities through `@theme` when the project has Tailwind, plain variables when not. */
export function tokensCss(tailwind: boolean): string {
  if (!tailwind) {
    return `/*
 * Design tokens as CSS variables: screens and components use them in their own styles,
 * var(--accent), var(--radius-control), var(--text-body)…
 *
 * Light values live in :root, dark overrides in :root[data-theme="dark"]. A "@group Name"
 * comment starts a group in the viewer; a comment right above a token describes it.
 */

${COLORS}
  /* @group Type and shape */
${SCALE}
  color-scheme: light;
}

${DARK}
${BODY}`
  }
  return `/*
 * Design tokens. Screens get Tailwind v4 with these as utilities (bg-surface, text-ink,
 * border-rule, rounded-control, text-body…) and as CSS variables (var(--accent)…).
 *
 * Light values live in :root, dark overrides in :root[data-theme="dark"], and @theme inline
 * maps them to Tailwind. A "@group Name" comment starts a group in the viewer; a comment right
 * above a token describes it.
 */

${COLORS}
  color-scheme: light;
}

${DARK}
@theme inline {
${SCALE}
  --color-bg: var(--bg);
  --color-surface: var(--surface);
  --color-soft: var(--soft);
  --color-ink: var(--ink);
  --color-ink-2: var(--ink-2);
  --color-muted: var(--muted);
  --color-rule: var(--rule);
  --color-rule-strong: var(--rule-strong);
  --color-accent: var(--accent);
  --color-accent-ink: var(--accent-ink);
  --color-accent-soft: var(--accent-soft);
  --color-ok: var(--ok);
  --color-ok-soft: var(--ok-soft);
  --color-danger: var(--danger);
  --color-danger-soft: var(--danger-soft);
}

@layer base {
${BODY.replace(/^(?=.)/gm, '  ').trimEnd()}
}
`
}

export const OVERVIEW_MD = `# Overview

What this product is, who it is for, and the three or four principles every screen follows.

## Principles

- **One thing per screen.** Each view has one primary action.
- **Quiet chrome.** Neutral surfaces; the accent marks what the user can act on.

## Voice

How the interface talks: sentence case, plain verbs, no exclamation marks.
`

export const BUTTON_CSS = `.button {
  display: inline-flex;
  height: 36px;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 0 14px;
  border: 1px solid transparent;
  border-radius: var(--radius-control);
  font: 500 var(--text-body) / 1 var(--font-sans);
  cursor: pointer;
  transition:
    background-color 120ms,
    opacity 120ms;
}
.button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}
.button-primary {
  background: var(--accent);
  color: var(--accent-ink);
}
.button-primary:hover:not(:disabled) {
  opacity: 0.9;
}
.button-secondary {
  border-color: var(--rule-strong);
  background: var(--surface);
  color: var(--ink);
}
.button-ghost {
  background: transparent;
  color: var(--ink-2);
}
.button-secondary:hover:not(:disabled),
.button-ghost:hover:not(:disabled) {
  background: var(--soft);
}
.button-specimen {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 32px;
}
.button-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}
`

export interface StarterFile {
  /** Relative to `.design/system`. */
  path: string
  content: string
}

const SPECIMEN_DOC = (source: string | null) => [
  '@title Button',
  '@group Actions',
  '@description One primary action per view, secondary for the rest, ghost inside toolbars.',
  ...(source ? [`@source ${source}`] : []),
]

const jsDoc = (lines: string[]) => `/**\n${lines.map((line) => ` * ${line}`).join('\n')}\n */\n`
const htmlDoc = (lines: string[]) => `<!--\n${lines.join('\n')}\n-->\n`

/** The specimen's markup with `Button` components, for the frameworks that write it as a template. */
const SPECIMEN_MARKUP = (tag: string, disabled: string) => `<div class="button-specimen">
  <div class="button-row">
    <${tag} kind="primary">Save changes</${tag}>
    <${tag}>Cancel</${tag}>
    <${tag} kind="ghost">More</${tag}>
  </div>
  <div class="button-row">
    <${tag} kind="primary" ${disabled}>Save changes</${tag}>
    <${tag} ${disabled}>Cancel</${tag}>
  </div>
</div>`

const indent = (text: string, by: string) => text.replace(/\n(?=.)/g, `\n${by}`)

/** The starter button and its specimen, in the project's framework. */
export function buttonFiles(framework: Framework): StarterFile[] {
  const css = { path: 'components/button.css', content: BUTTON_CSS }
  switch (framework) {
    case 'react':
    case 'preact':
    case 'solid': {
      const classAttr = framework === 'react' ? 'className' : 'class'
      const component =
        framework === 'solid'
          ? `import { type JSX, splitProps } from 'solid-js'
import './button.css'

export type ButtonKind = 'primary' | 'secondary' | 'ghost'

export function Button(props: JSX.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: ButtonKind }) {
  const [own, rest] = splitProps(props, ['kind', 'class'])
  return <button type="button" class={\`button button-\${own.kind ?? 'secondary'} \${own.class ?? ''}\`} {...rest} />
}
`
          : `${framework === 'react' ? `import type { ButtonHTMLAttributes } from 'react'` : `import type { JSX } from 'preact'`}
import './button.css'

export type ButtonKind = 'primary' | 'secondary' | 'ghost'

export function Button({
  kind = 'secondary',
  ${classAttr}: extra = '',
  ...rest
}: ${framework === 'react' ? 'ButtonHTMLAttributes<HTMLButtonElement>' : 'JSX.ButtonHTMLAttributes<HTMLButtonElement>'} & { kind?: ButtonKind }) {
  return <button type="button" ${classAttr}={\`button button-\${kind} \${extra}\`} {...rest} />
}
`
      return [
        css,
        { path: 'components/button.tsx', content: component },
        {
          path: 'specimens/button.tsx',
          content: `${jsDoc(SPECIMEN_DOC('../components/button.tsx'))}import { Button } from '@system/components/button'

export default function ButtonSpecimen() {
  return (
    ${indent(SPECIMEN_MARKUP('Button', 'disabled'), '    ').replaceAll('class=', `${classAttr}=`)}
  )
}
`,
        },
      ]
    }
    case 'vue':
      return [
        css,
        {
          path: 'components/Button.vue',
          content: `<script setup lang="ts">
import './button.css'

withDefaults(defineProps<{ kind?: 'primary' | 'secondary' | 'ghost'; disabled?: boolean }>(), { kind: 'secondary' })
</script>

<template>
  <button type="button" :class="['button', \`button-\${kind}\`]" :disabled="disabled"><slot /></button>
</template>
`,
        },
        {
          path: 'specimens/button.vue',
          content: `${htmlDoc(SPECIMEN_DOC('../components/Button.vue'))}<script setup lang="ts">
import Button from '@system/components/Button.vue'
</script>

<template>
  ${indent(SPECIMEN_MARKUP('Button', 'disabled'), '  ')}
</template>
`,
        },
      ]
    case 'svelte':
      return [
        css,
        {
          path: 'components/Button.svelte',
          content: `<script lang="ts">
  import type { Snippet } from 'svelte'
  import './button.css'

  let {
    kind = 'secondary',
    disabled = false,
    children,
  }: { kind?: 'primary' | 'secondary' | 'ghost'; disabled?: boolean; children: Snippet } = $props()
</script>

<button type="button" class={['button', \`button-\${kind}\`]} {disabled}>{@render children()}</button>
`,
        },
        {
          path: 'specimens/button.svelte',
          content: `${htmlDoc(SPECIMEN_DOC('../components/Button.svelte'))}<script lang="ts">
  import Button from '@system/components/Button.svelte'
</script>

${SPECIMEN_MARKUP('Button', 'disabled')}
`,
        },
      ]
    case 'angular':
      return [
        css,
        {
          path: 'components/button.ts',
          content: `import { Component, input } from '@angular/core'
import './button.css'

@Component({
  selector: 'ui-button',
  template: \`<button type="button" [class]="'button button-' + kind()" [disabled]="disabled()"><ng-content /></button>\`,
})
export class Button {
  readonly kind = input<'primary' | 'secondary' | 'ghost'>('secondary')
  readonly disabled = input(false)
}
`,
        },
        {
          path: 'specimens/button.ts',
          content: `${jsDoc(SPECIMEN_DOC('../components/button.ts'))}import { Component } from '@angular/core'
import { Button } from '@system/components/button'

@Component({
  selector: 'button-specimen',
  imports: [Button],
  template: \`
    ${indent(SPECIMEN_MARKUP('ui-button', '[disabled]="true"'), '    ')}
  \`,
})
export default class ButtonSpecimen {}
`,
        },
      ]
    case 'astro':
      return [
        css,
        {
          path: 'components/Button.astro',
          content: `---
import './button.css'

interface Props {
  kind?: 'primary' | 'secondary' | 'ghost'
  disabled?: boolean
}
const { kind = 'secondary', disabled = false } = Astro.props
---

<button type="button" class:list={['button', \`button-\${kind}\`]} disabled={disabled}><slot /></button>
`,
        },
        {
          path: 'specimens/button.astro',
          content: `---
${jsDoc(SPECIMEN_DOC('../components/Button.astro'))}import Button from '@system/components/Button.astro'
---

${SPECIMEN_MARKUP('Button', 'disabled')}
`,
        },
      ]
    default:
      return [
        css,
        {
          path: 'specimens/button.html',
          content: `${htmlDoc(SPECIMEN_DOC(null))}<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <link rel="stylesheet" href="../components/button.css" />
  </head>
  <body>
    ${indent(
      SPECIMEN_MARKUP('button', 'disabled')
        .replace(/<button kind="(\w+)"/g, '<button type="button" class="button button-$1"')
        .replace(/<button( disabled)?>/g, '<button type="button" class="button button-secondary"$1>'),
      '    ',
    )}
  </body>
</html>
`,
        },
      ]
  }
}

/** The starter screen's file name in the project's framework. */
export function mainScreenFile(framework: Framework): string {
  switch (framework) {
    case 'react':
    case 'preact':
    case 'solid':
      return 'Main.tsx'
    case 'vue':
      return 'Main.vue'
    case 'svelte':
      return 'Main.svelte'
    case 'angular':
      return 'main.ts'
    case 'astro':
      return 'Main.astro'
    default:
      return 'main.html'
  }
}

export function canvasJson(title: string, screen: string): string {
  return `${JSON.stringify(
    {
      title,
      pages: [
        {
          id: 'main',
          title: 'Main',
          sections: [{ title: 'Screens', items: [{ src: `screens/${screen}`, device: 'desktop' }] }],
        },
      ],
    },
    null,
    2,
  )}\n`
}

export const MAIN_CSS = `.main {
  box-sizing: border-box;
  display: grid;
  min-height: 100vh;
  place-items: center;
  padding: 40px;
}
.main-card {
  max-width: 28rem;
  text-align: center;
}
.main-card h1 {
  margin: 0;
  font-size: 24px;
  font-weight: 600;
}
.main-card p {
  margin: 8px 0 0;
  font-size: 14px;
  opacity: 0.7;
}
`

/** The starter screen of a new canvas; it takes its styles from `main.css` beside it. */
export function mainScreen(canvasId: string, framework: Framework): string {
  const file = mainScreenFile(framework)
  const markup = (classAttr = 'class') => `<main ${classAttr}="main">
  <div ${classAttr}="main-card">
    <h1>New canvas</h1>
    <p>Edit .design/canvas/${canvasId}/screens/${file} and the canvas updates on save.</p>
  </div>
</main>`
  switch (framework) {
    case 'react':
    case 'preact':
    case 'solid':
      return `import './main.css'

export default function Main() {
  return (
    ${indent(markup(framework === 'react' ? 'className' : 'class'), '    ')}
  )
}
`
    case 'vue':
      return `<script setup lang="ts">
import './main.css'
</script>

<template>
  ${indent(markup(), '  ')}
</template>
`
    case 'svelte':
      return `<script lang="ts">
  import './main.css'
</script>

${markup()}
`
    case 'angular':
      return `import { Component } from '@angular/core'
import './main.css'

@Component({
  selector: 'app-main',
  template: \`
    ${indent(markup(), '    ')}
  \`,
})
export default class Main {}
`
    case 'astro':
      return `---
import './main.css'
---

${markup()}
`
    default:
      return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Main</title>
    <link rel="stylesheet" href="./main.css" />
  </head>
  <body>
    ${indent(markup(), '    ')}
  </body>
</html>
`
  }
}
