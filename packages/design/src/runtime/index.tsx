/**
 * Runs inside every frame of a React project. Screens may import it as `@design/runtime`:
 *
 *   import { holdReady, useTheme, useScreen } from '@design/runtime'
 *
 * The framework-neutral part lives in `core.ts`; Vue projects get `vue.ts` instead.
 */
// First: the core (and with it every frame's own storage), before any module that reads it.

import { Component, type ComponentType, type ReactNode, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { boot, config, currentTheme, recordError, screenHost, subscribeTheme, type Theme } from './core'

export { boot, go, type HotContext, hmr, holdReady, type Theme, useScreen } from './core'
export { TypographySpecimen } from './typography'

/** The theme the viewer shows this screen in. */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribeTheme, currentTheme, currentTheme)
}

class Boundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  override state: { error: Error | null } = { error: null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  override componentDidCatch(error: Error) {
    recordError(error.message)
  }

  override render() {
    const { error } = this.state
    if (!error) return this.props.children
    return (
      <div
        style={{
          boxSizing: 'border-box',
          minHeight: '100vh',
          padding: 24,
          background: '#fce8e6',
          color: '#7a1a12',
          font: '13px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace',
        }}
      >
        <div style={{ fontWeight: 600, marginBottom: 8 }}>This screen crashed while rendering</div>
        <div style={{ whiteSpace: 'pre-wrap' }}>{error.message}</div>
        {error.stack ? (
          <pre style={{ marginTop: 12, whiteSpace: 'pre-wrap', opacity: 0.75, fontSize: 12 }}>{error.stack}</pre>
        ) : null}
      </div>
    )
  }
}

/** Render a screen component with the props canvas.json gave it. */
export function mount(Screen: ComponentType<Record<string, unknown>>) {
  boot()
  createRoot(screenHost()).render(
    <Boundary>
      <Screen {...config.props} />
    </Boundary>,
  )
}
