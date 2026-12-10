/**
 * Angular screens: a standalone component as the module's default export, bootstrapped with the
 * project's own Angular (zoneless); foss-design ships none. canvas.json props go to the component's
 * inputs of the same name.
 *
 *   import { useTheme, holdReady } from '@design/runtime'
 *   readonly theme = useTheme() // a signal: theme()
 */
import * as core from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { currentTheme, mountWith, showCrash, subscribeTheme, type Theme } from './index'

export * from './index'

/** The theme the viewer shows this screen in, as a readonly signal. */
export function useTheme(): core.Signal<Theme> {
  const theme = core.signal<Theme>(currentTheme())
  subscribeTheme((next) => theme.set(next))
  return theme.asReadonly()
}

type Providers = core.Provider | core.EnvironmentProviders

/** Zoneless change detection, under its name in the project's Angular version. */
function zoneless(): Providers[] {
  const angular = core as unknown as Record<string, (() => Providers) | undefined>
  const provide = angular.provideZonelessChangeDetection ?? angular.provideExperimentalZonelessChangeDetection
  return provide ? [provide()] : []
}

/** Bootstrap a standalone screen component with the props canvas.json gave it. */
export function mount(Screen: core.Type<unknown>) {
  mountWith(async (host, props) => {
    const app = await createApplication({
      providers: [
        ...zoneless(),
        { provide: core.ErrorHandler, useValue: { handleError: (error: unknown) => showCrash(error, host) } },
      ],
    })
    const ref = core.createComponent(Screen, { environmentInjector: app.injector, hostElement: host })
    const inputs = new Set((core.reflectComponentType(Screen)?.inputs ?? []).map((input) => input.templateName))
    for (const [name, value] of Object.entries(props)) if (inputs.has(name)) ref.setInput(name, value)
    app.attachView(ref.hostView)
    ref.changeDetectorRef.detectChanges()
  })
}
