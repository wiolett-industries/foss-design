<script setup lang="ts">
defineProps<{ kind?: 'primary' | 'secondary' }>()
</script>

<template>
  <button type="button" :class="['button', kind === 'secondary' && 'secondary']"><slot /></button>
</template>
