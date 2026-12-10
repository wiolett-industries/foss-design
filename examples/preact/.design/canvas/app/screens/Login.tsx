import { useTheme } from '@design/runtime'
import '../styles.css'

export default function Login({ email = '' }: { email?: string }) {
  const theme = useTheme()
  return (
    <main class="screen">
      <h1>Sign in</h1>
      <p class="muted">Preact screen, {theme} theme</p>
      <label class="field">
        Email <input value={email} type="email" />
      </label>
      <a class="button" href="/home">
        Continue
      </a>
    </main>
  )
}
