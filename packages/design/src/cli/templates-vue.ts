/** Starter files for a Vue project (design.json `"framework": "vue"`): the system's components and screens in SFCs. */

export const BUTTON_VUE = `<script setup lang="ts">
export type ButtonKind = 'primary' | 'secondary' | 'ghost'

const props = withDefaults(defineProps<{ kind?: ButtonKind; disabled?: boolean }>(), { kind: 'secondary' })

const KIND: Record<ButtonKind, string> = {
  primary: 'bg-accent text-accent-ink hover:opacity-90',
  secondary: 'border border-rule-strong bg-surface text-ink hover:bg-soft',
  ghost: 'text-ink-2 hover:bg-soft',
}
</script>

<template>
  <button
    type="button"
    :disabled="props.disabled"
    :class="[
      'inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-control px-3.5 text-body font-medium transition disabled:cursor-not-allowed disabled:opacity-45',
      KIND[props.kind],
    ]"
  >
    <slot />
  </button>
</template>
`

export const INPUT_VUE = `<script setup lang="ts">
const model = defineModel<string>({ default: '' })
defineProps<{ label?: string; placeholder?: string; hint?: string; invalid?: boolean }>()
</script>

<template>
  <label class="flex flex-col gap-1.5">
    <span v-if="label" class="text-sm font-medium text-ink-2">{{ label }}</span>
    <input
      v-model="model"
      :placeholder="placeholder"
      :aria-invalid="invalid || undefined"
      :class="[
        'h-9 rounded-control border bg-surface px-3 text-body text-ink outline-none transition placeholder:text-muted focus:border-accent',
        invalid ? 'border-danger' : 'border-rule',
      ]"
    />
    <span v-if="hint" :class="['text-xs', invalid ? 'text-danger' : 'text-muted']">{{ hint }}</span>
  </label>
</template>
`

export const CARD_VUE = `<script setup lang="ts">
defineProps<{ title?: string }>()
</script>

<template>
  <section class="rounded-card border border-rule bg-surface p-5">
    <h3 v-if="title" class="mb-3 text-base font-semibold text-ink">{{ title }}</h3>
    <slot />
    <footer v-if="$slots.footer" class="mt-4 flex justify-end gap-2 border-t border-rule pt-4">
      <slot name="footer" />
    </footer>
  </section>
</template>
`

export const BUTTON_SPECIMEN_VUE = `<!--
  @title Button
  @group Actions
  @description One primary action per view, secondary for the rest, ghost inside toolbars.
  @source ../components/Button.vue
-->
<script setup lang="ts">
import Button from '@system/components/Button.vue'
</script>

<template>
  <div class="flex flex-col gap-6 p-8">
    <div class="flex flex-wrap items-center gap-3">
      <Button kind="primary">Save changes</Button>
      <Button>Cancel</Button>
      <Button kind="ghost">More</Button>
    </div>
    <div class="flex flex-wrap items-center gap-3">
      <Button kind="primary" disabled>Save changes</Button>
      <Button disabled>Cancel</Button>
    </div>
  </div>
</template>
`

export const INPUT_SPECIMEN_VUE = `<!--
  @title Input
  @group Forms
  @description A labelled text field with an optional hint; invalid turns the border and the hint red.
  @source ../components/Input.vue
-->
<script setup lang="ts">
import { ref } from 'vue'
import Input from '@system/components/Input.vue'

const email = ref('ada@example.com')
</script>

<template>
  <div class="flex max-w-sm flex-col gap-5 p-8">
    <Input v-model="email" label="Email" hint="We never share it." />
    <Input label="Name" placeholder="Ada Lovelace" />
    <Input label="Password" invalid hint="At least 8 characters." />
  </div>
</template>
`

export const CARD_SPECIMEN_VUE = `<!--
  @title Card
  @group Layout
  @description A titled surface for one group of content; actions go in the footer.
  @source ../components/Card.vue
-->
<script setup lang="ts">
import Button from '@system/components/Button.vue'
import Card from '@system/components/Card.vue'
</script>

<template>
  <div class="max-w-md p-8">
    <Card title="Workspace">
      <p class="text-body text-ink-2">Invite people and manage who can edit this workspace.</p>
      <template #footer>
        <Button>Cancel</Button>
        <Button kind="primary">Invite</Button>
      </template>
    </Card>
  </div>
</template>
`

export function mainScreenVue(canvasId: string): string {
  return `<script setup lang="ts">
import { useTheme } from '@design/runtime'

const theme = useTheme()
</script>

<template>
  <main class="grid min-h-screen place-items-center p-10">
    <div class="max-w-md text-center">
      <h1 class="text-2xl font-semibold">New canvas</h1>
      <p class="mt-2 text-sm opacity-70">
        Edit .design/canvas/${canvasId}/screens/Main.vue and the canvas updates on save ({{ theme }} theme).
      </p>
    </div>
  </main>
</template>
`
}
