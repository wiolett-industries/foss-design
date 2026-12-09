import { defineComponent, h, onBeforeUnmount, onMounted, type PropType, ref, type VNode, watchEffect } from 'vue'

interface TokenValue {
  raw: string
  value: string
}

interface TypeToken {
  name: string
  kind: string
  utility?: string
  light?: TokenValue
  lineHeight?: string
  description?: string
}

const PANGRAMS = [
  'The quick brown fox jumps over the lazy dog',
  'Съешь же ещё этих мягких французских булок, да выпей чаю',
]

const label = { font: '500 12px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace' }

/** The Vue twin of `typography.tsx`: families, the type scale and weights of the system. */
export const TypographySpecimen = defineComponent({
  name: 'TypographySpecimen',
  props: {
    tokens: { type: Array as PropType<TypeToken[]>, default: () => [] },
    sample: { type: String, default: undefined },
  },
  setup(props) {
    const dark = ref(document.documentElement.dataset.theme === 'dark')
    let observer: MutationObserver | undefined
    onMounted(() => {
      observer = new MutationObserver(() => {
        dark.value = document.documentElement.dataset.theme === 'dark'
      })
      observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'class'] })
    })
    onBeforeUnmount(() => observer?.disconnect())
    // The system's own background and text color, or the browser's canvas colors for the theme.
    watchEffect(() => {
      void dark.value
      const body = document.body
      body.style.removeProperty('background')
      body.style.removeProperty('color')
      const clear = (color: string) => color === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(color)
      if (
        clear(getComputedStyle(body).backgroundColor) &&
        clear(getComputedStyle(document.documentElement).backgroundColor)
      ) {
        body.style.background = 'Canvas'
        body.style.color = 'CanvasText'
      }
    })

    return () => {
      const ink = 'currentColor'
      const muted = 'color-mix(in srgb, currentColor 58%, transparent)'
      const rule = 'color-mix(in srgb, currentColor 14%, transparent)'
      const tokens = props.tokens
      const fonts = tokens.filter((token) => token.kind === 'font')
      const sizes = tokens.filter((token) => token.kind === 'text')
      const weights = tokens.filter((token) => token.kind === 'weight')
      const text = props.sample ?? PANGRAMS[0]!
      const heading = (title: string) =>
        h(
          'div',
          {
            style: {
              ...label,
              color: muted,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              padding: '20px 24px 8px',
            },
          },
          title,
        )
      const row = { borderTop: `1px solid ${rule}`, padding: '16px 24px' }
      const meta = (token: TypeToken, extra?: string) =>
        h(
          'div',
          { style: { ...label, color: muted, display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '8px' } },
          [
            h('span', { style: { color: ink } }, token.name),
            token.utility !== undefined ? h('span', token.utility) : null,
            h('span', extra ?? token.light?.raw ?? ''),
          ],
        )
      const children: (VNode | null)[] = []
      if (fonts.length) children.push(heading('Families'))
      for (const token of fonts)
        children.push(
          h('div', { key: `f-${token.name}`, style: row }, [
            meta(token, token.light?.value),
            h(
              'div',
              { style: { fontFamily: token.light?.value, display: 'flex', alignItems: 'baseline', gap: '24px' } },
              [
                h('span', { style: { fontSize: '56px', lineHeight: 1 } }, 'Aa'),
                h(
                  'span',
                  {
                    style: { display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '18px', lineHeight: 1.4 },
                  },
                  [
                    ...(props.sample ? [props.sample] : PANGRAMS).map((line) => h('span', { key: line }, line)),
                    h('span', { style: { color: muted, fontSize: '15px' } }, '0123456789 — ¶ & @ ₽ € $ %'),
                  ],
                ),
              ],
            ),
          ]),
        )
      if (sizes.length) children.push(heading('Type scale'))
      for (const token of sizes)
        children.push(
          h('div', { key: `s-${token.name}`, style: row }, [
            meta(token, [token.light?.value, token.lineHeight].filter(Boolean).join(' / ')),
            h(
              'div',
              {
                style: {
                  fontSize: token.light?.value,
                  lineHeight: token.lineHeight,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                },
              },
              text,
            ),
          ]),
        )
      if (weights.length) children.push(heading('Weights'))
      for (const token of weights)
        children.push(
          h(
            'div',
            { key: `w-${token.name}`, style: { ...row, display: 'flex', alignItems: 'baseline', gap: '16px' } },
            [
              h('div', { style: { fontWeight: token.light?.value, fontSize: '22px', flex: 1 } }, text),
              h('div', { style: { ...label, color: muted } }, `${token.name} ${token.light?.value ?? ''}`),
            ],
          ),
        )
      return h('div', { style: { paddingBottom: '12px' } }, children)
    }
  },
})
