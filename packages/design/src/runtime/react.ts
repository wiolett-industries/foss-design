/**
 * React screens, rendered with the project's own React (`react-dom/client`); foss-design ships none.
 *
 *   import { useTheme, holdReady } from '@design/runtime'
 */
import { Component, type ComponentType, createElement, type ReactNode, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { crashPanel, currentTheme, mountWith, reportError, subscribeTheme, type Theme } from './index'

export * from './index'

class Boundary extends Component<{ children?: ReactNode }, { error: Error | null }> {
  override state: { error: Error | null } = { error: null }

  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error : new Error(String(error)) }
  }

  override componentDidCatch(error: unknown) {
    reportError(error)
  }

  override render() {
    const { error } = this.state
    if (!error) return this.props.children ?? null
    return createElement('div', {
      ref: (node: HTMLDivElement | null) => {
        node?.replaceChildren(crashPanel(error))
      },
    })
  }
}

/** The theme the viewer shows this screen in; the component renders again when it switches. */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribeTheme, currentTheme, currentTheme)
}

/** Render a screen component with the props canvas.json gave it. */
export function mount(Screen: ComponentType<Record<string, unknown>>) {
  mountWith((host, props) => {
    createRoot(host).render(createElement(Boundary, null, createElement(Screen, props)))
  })
}
