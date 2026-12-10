import type { JSX } from 'solid-js'

export function Button(props: { kind?: 'primary' | 'secondary'; children: JSX.Element }) {
  return (
    <button type="button" class={props.kind === 'secondary' ? 'button secondary' : 'button'}>
      {props.children}
    </button>
  )
}
