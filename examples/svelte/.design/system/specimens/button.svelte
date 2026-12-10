<!--
@title Button
@group Actions
@description One primary action per view.
@source ../components/Button.svelte
-->
<script lang="ts">
  import Button from '@system/components/Button.svelte'
  import '../../canvas/app/styles.css'
</script>

<div class="row">
  <Button>Save</Button>
  <Button kind="secondary">Cancel</Button>
</div>
