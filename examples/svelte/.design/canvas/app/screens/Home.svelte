<script lang="ts">
  import '../styles.css'

  let count = $state(0)
</script>

<main class="screen">
  <h1>Welcome back</h1>
  <p class="muted">Clicked {count} times</p>
  <button class="button" type="button" onclick={() => count++}>Click</button>
  <a class="button secondary" href="/">Sign out</a>
</main>
