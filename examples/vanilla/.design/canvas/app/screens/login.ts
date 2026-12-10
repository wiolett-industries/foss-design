import { currentTheme, subscribeTheme } from '@design/runtime'
import '../styles.css'

/** A screen without a framework: it builds its own DOM in `host`. */
export default function login(host: HTMLElement, props: { email?: string }) {
  host.innerHTML = `
    <main class="screen">
      <h1>Sign in</h1>
      <p class="muted" data-theme-label></p>
      <label class="field">Email <input type="email" /></label>
      <a class="button" href="/home">Continue</a>
    </main>`
  host.querySelector('input')!.value = props.email ?? ''
  const label = host.querySelector<HTMLElement>('[data-theme-label]')!
  const show = () => {
    label.textContent = `Plain TypeScript screen, ${currentTheme()} theme`
  }
  show()
  return subscribeTheme(show)
}
