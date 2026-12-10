/**
 * The typography page of the style guide: font families, the type scale and weights, set in the
 * design system's own stylesheet. Built with plain DOM, so it renders the same in every project,
 * whatever framework the project's screens use.
 */
import { boot, screenHost, screenInfo, showCrash } from './index'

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

const LABEL = 'font:500 12px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace'
const MUTED = 'color-mix(in srgb, currentColor 58%, transparent)'
const RULE = 'color-mix(in srgb, currentColor 14%, transparent)'

function el(tag: string, style: string, ...children: (Node | string | null)[]): HTMLElement {
  const node = document.createElement(tag)
  node.style.cssText = style
  for (const child of children) if (child !== null) node.append(child)
  return node
}

/**
 * The system's own page paints its background and text color, so the theme toggle shows both;
 * a system that paints neither gets the browser's canvas colors for the theme.
 */
function paintCanvas() {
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
}

function render(host: HTMLElement, tokens: TypeToken[], sample: string | undefined) {
  const fonts = tokens.filter((token) => token.kind === 'font')
  const sizes = tokens.filter((token) => token.kind === 'text')
  const weights = tokens.filter((token) => token.kind === 'weight')
  const text = sample ?? PANGRAMS[0]!
  const row = `border-top:1px solid ${RULE};padding:16px 24px`
  const heading = (title: string) =>
    el('div', `${LABEL};color:${MUTED};text-transform:uppercase;letter-spacing:.06em;padding:20px 24px 8px`, title)
  const meta = (token: TypeToken, extra?: string) =>
    el(
      'div',
      `${LABEL};color:${MUTED};display:flex;gap:12px;flex-wrap:wrap;margin-bottom:8px`,
      el('span', 'color:currentColor', token.name),
      token.utility !== undefined ? el('span', '', token.utility) : null,
      el('span', '', extra ?? token.light?.raw ?? ''),
    )

  const page = el('div', 'padding-bottom:12px')
  if (fonts.length) page.append(heading('Families'))
  for (const token of fonts) {
    const lines = el('span', 'display:flex;flex-direction:column;gap:4px;font-size:18px;line-height:1.4')
    for (const line of sample ? [sample] : PANGRAMS) lines.append(el('span', '', line))
    lines.append(el('span', `color:${MUTED};font-size:15px`, '0123456789 — ¶ & @ ₽ € $ %'))
    const specimen = el(
      'div',
      'display:flex;align-items:baseline;gap:24px',
      el('span', 'font-size:56px;line-height:1', 'Aa'),
      lines,
    )
    specimen.style.fontFamily = token.light?.value ?? ''
    page.append(el('div', row, meta(token, token.light?.value), specimen))
  }
  if (sizes.length) page.append(heading('Type scale'))
  for (const token of sizes) {
    const line = el('div', 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis', text)
    line.style.fontSize = token.light?.value ?? ''
    line.style.lineHeight = token.lineHeight ?? ''
    page.append(el('div', row, meta(token, [token.light?.value, token.lineHeight].filter(Boolean).join(' / ')), line))
  }
  if (weights.length) page.append(heading('Weights'))
  for (const token of weights) {
    const line = el('div', 'font-size:22px;flex:1', text)
    line.style.fontWeight = token.light?.value ?? ''
    page.append(
      el(
        'div',
        `${row};display:flex;align-items:baseline;gap:16px`,
        line,
        el('div', `${LABEL};color:${MUTED}`, `${token.name} ${token.light?.value ?? ''}`),
      ),
    )
  }
  host.replaceChildren(page)
}

/** Render the typography specimen with the tokens canvas props carry. */
export function mountTypography() {
  boot()
  const host = screenHost()
  try {
    const { props } = screenInfo()
    render(host, (props.tokens as TypeToken[] | undefined) ?? [], props.sample as string | undefined)
    paintCanvas()
    new MutationObserver(paintCanvas).observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class'],
    })
  } catch (error) {
    showCrash(error, host)
  }
}
