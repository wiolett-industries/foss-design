/**
 * Runs inside every frame of a Vue project (design.json `"framework": "vue"`). Screens may import
 * it as `@design/runtime`:
 *
 *   import { holdReady, useTheme, useScreen } from '@design/runtime'
 *
 * Same API as the React runtime, except `useTheme()` returns a readonly ref.
 */
// First: the core (and with it every frame's own storage), before any module that reads it.

import { type Component, createApp, getCurrentScope, onScopeDispose, type Ref, readonly, shallowRef } from 'vue'
import { boot, config, crashPanel, currentTheme, recordError, screenHost, subscribeTheme, type Theme } from './core'

export { boot, go, type HotContext, hmr, holdReady, type Theme, useScreen } from './core'
export { TypographySpecimen } from './typography-vue'

/** The theme the viewer shows this screen in, as a ref that follows the viewer's toggle. */
export function useTheme(): Readonly<Ref<Theme>> {
  const theme = shallowRef<Theme>(currentTheme())
  const stop = subscribeTheme(() => {
    theme.value = currentTheme()
  })
  if (getCurrentScope()) onScopeDispose(stop)
  return readonly(theme)
}

/** Render a screen component (an SFC) with the props canvas.json gave it. */
export function mount(Screen: Component) {
  boot()
  const host = screenHost()
  const app = createApp(Screen, config.props)
  let crashed = false
  // Vue's counterpart of the React error boundary: name the error to the viewer and `design check`,
  // and show it in place of the screen.
  app.config.errorHandler = (err) => {
    const error = err instanceof Error ? err : new Error(String(err))
    recordError(error.message)
    if (crashed) return
    crashed = true
    try {
      app.unmount()
    } catch {
      // The app may be half-mounted; the panel replaces whatever is left.
    }
    crashPanel(host, error)
  }
  app.config.warnHandler = (message) => {
    // Unknown components and failed prop checks are worth seeing, but they are no errors.
    console.warn(`[Vue warn] ${message}`)
  }
  try {
    app.mount(host)
  } catch (err) {
    app.config.errorHandler(err, null, 'mount')
  }
}
