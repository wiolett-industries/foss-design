<script lang="ts">
  import type { Snippet } from 'svelte'

  let { kind = 'primary', children }: { kind?: 'primary' | 'secondary'; children: Snippet } = $props()
</script>

<button type="button" class={['button', kind === 'secondary' && 'secondary']}>{@render children()}</button>
