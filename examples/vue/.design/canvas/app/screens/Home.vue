<script setup lang="ts">
import { ref } from 'vue'
import '../styles.css'

const count = ref(0)
</script>

<template>
  <main class="screen">
    <h1>Welcome back</h1>
    <p class="muted">Clicked {{ count }} times</p>
    <button class="button" type="button" @click="count++">Click</button>
    <a class="button secondary" href="/">Sign out</a>
  </main>
</template>
