/**
 * Vue screens (`.vue` single-file components), mounted with the project's own Vue; foss-design ships none.
 *
 *   import { useTheme, holdReady } from '@design/runtime'
 *   const theme = useTheme() // a readonly ref: theme.value
 */
import { type Component, createApp, getCurrentScope, onScopeDispose, type Ref, readonly, shallowRef } from 'vue'
import { currentTheme, mountWith, showCrash, subscribeTheme, type Theme } from './index'

export * from './index'

/** The theme the viewer shows this screen in, as a readonly ref. */
export function useTheme(): Readonly<Ref<Theme>> {
  const theme = shallowRef<Theme>(currentTheme())
  const off = subscribeTheme((next) => {
    theme.value = next
  })
  if (getCurrentScope()) onScopeDispose(off)
  return readonly(theme)
}

/** Mount a screen component with the props canvas.json gave it. */
export function mount(Screen: Component) {
  mountWith((host, props) => {
    const app = createApp(Screen, props)
    app.config.errorHandler = (error) => {
      queueMicrotask(() => {
        try {
          app.unmount()
        } catch {}
        showCrash(error, host)
      })
    }
    app.mount(host)
  })
}
