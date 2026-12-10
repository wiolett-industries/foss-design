import { useTheme } from '@design/runtime'
import '../styles.css'

export default function Login(props: { email?: string }) {
  const theme = useTheme()
  return (
    <main class="screen">
      <h1>Sign in</h1>
      <p class="muted">Solid screen, {theme()} theme</p>
      <label class="field">
        Email <input value={props.email ?? ''} type="email" />
      </label>
      <a class="button" href="/home">
        Continue
      </a>
    </main>
  )
}
