/**
 * Svelte 5 screens (`.svelte`), mounted with the project's own Svelte; foss-design ships none.
 *
 *   import { theme, holdReady } from '@design/runtime'
 *   // $theme in markup: a store with the viewer's theme
 */
import { type Component, mount as mountComponent } from 'svelte'
import { currentTheme, mountWith, subscribeTheme, type Theme } from './index'

export * from './index'

/** The viewer's theme as a Svelte store: `$theme`. */
export const theme = {
  subscribe(run: (value: Theme) => void): () => void {
    run(currentTheme())
    return subscribeTheme(run)
  },
}

/** The theme store, for parity with the other adapters. */
export function useTheme() {
  return theme
}

/** Mount a screen component with the props canvas.json gave it. */
export function mount(Screen: Component<Record<string, unknown>>) {
  mountWith((host, props) => {
    mountComponent(Screen, { target: host, props })
  })
}
