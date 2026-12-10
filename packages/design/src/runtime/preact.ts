/**
 * Preact screens, rendered with the project's own Preact; foss-design ships none.
 *
 *   import { useTheme, holdReady } from '@design/runtime'
 */
import { Component, type ComponentType, h, render, type VNode } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { crashPanel, currentTheme, mountWith, reportError, subscribeTheme, type Theme } from './index'

export * from './index'

class Boundary extends Component<{ children?: VNode }, { error: Error | null }> {
  override state: { error: Error | null } = { error: null }

  override componentDidCatch(error: unknown) {
    this.setState({ error: reportError(error) })
  }

  override render() {
    const { error } = this.state
    if (!error) return this.props.children ?? null
    return h('div', {
      ref: (node: HTMLDivElement | null) => {
        node?.replaceChildren(crashPanel(error))
      },
    })
  }
}

/** The theme the viewer shows this screen in; the component renders again when it switches. */
export function useTheme(): Theme {
  const [theme, setTheme] = useState(currentTheme)
  useEffect(() => subscribeTheme(setTheme), [])
  return theme
}

/** Render a screen component with the props canvas.json gave it. */
export function mount(Screen: ComponentType<Record<string, unknown>>) {
  mountWith((host, props) => {
    render(h(Boundary, null, h(Screen, props)), host)
  })
}
