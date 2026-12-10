import type { ComponentChildren } from 'preact'

export function Button({ kind = 'primary', children }: { kind?: 'primary' | 'secondary'; children: ComponentChildren }) {
  return (
    <button type="button" class={kind === 'secondary' ? 'button secondary' : 'button'}>
      {children}
    </button>
  )
}
