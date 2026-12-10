import { createSignal } from 'solid-js'
import '../styles.css'

export default function Home() {
  const [count, setCount] = createSignal(0)
  return (
    <main class="screen">
      <h1>Welcome back</h1>
      <p class="muted">Clicked {count()} times</p>
      <button class="button" type="button" onClick={() => setCount(count() + 1)}>
        Click
      </button>
      <a class="button secondary" href="/">
        Sign out
      </a>
    </main>
  )
}
