/**
 * Solid screens, rendered with the project's own `solid-js`; foss-design ships none.
 *
 *   import { useTheme, holdReady } from '@design/runtime'
 *   const theme = useTheme() // an accessor: theme()
 */
import {
  type Accessor,
  type Component,
  createComponent,
  createSignal,
  ErrorBoundary,
  getOwner,
  onCleanup,
} from 'solid-js'
import { render } from 'solid-js/web'
import { crashPanel, currentTheme, mountWith, reportError, subscribeTheme, type Theme } from './index'

export * from './index'

/** The theme the viewer shows this screen in, as a signal. */
export function useTheme(): Accessor<Theme> {
  const [theme, setTheme] = createSignal<Theme>(currentTheme())
  const off = subscribeTheme(setTheme)
  if (getOwner()) onCleanup(off)
  return theme
}

/** Render a screen component with the props canvas.json gave it. */
export function mount(Screen: Component<Record<string, unknown>>) {
  mountWith((host, props) => {
    render(
      () =>
        createComponent(ErrorBoundary, {
          fallback: (error: unknown) => crashPanel(reportError(error)),
          get children() {
            return createComponent(Screen, props)
          },
        }),
      host,
    )
  })
}
