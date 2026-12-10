<!--
@title Button
@group Actions
@description One primary action per view.
@source ../components/Button.vue
-->
<script setup lang="ts">
import Button from '@system/components/Button.vue'
import '../../canvas/app/styles.css'
</script>

<template>
  <div class="row">
    <Button>Save</Button>
    <Button kind="secondary">Cancel</Button>
  </div>
</template>
