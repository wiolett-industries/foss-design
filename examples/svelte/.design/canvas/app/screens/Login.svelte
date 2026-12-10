<script lang="ts">
  import { theme } from '@design/runtime'
  import '../styles.css'

  let { email = '' }: { email?: string } = $props()
</script>

<main class="screen">
  <h1>Sign in</h1>
  <p class="muted">Svelte screen, {$theme} theme</p>
  <label class="field">Email <input value={email} type="email" /></label>
  <a class="button" href="/home">Continue</a>
</main>
