<script setup lang="ts">
import { useTheme } from '@design/runtime'
import '../styles.css'

const props = defineProps<{ email?: string }>()
const theme = useTheme()
</script>

<template>
  <main class="screen">
    <h1>Sign in</h1>
    <p class="muted">Vue screen, {{ theme }} theme</p>
    <label class="field">Email <input :value="props.email ?? ''" type="email" /></label>
    <a class="button" href="/home">Continue</a>
  </main>
</template>
