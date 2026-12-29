export const INK = '#120F22'
const hx = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
export const mix = (a, b, t) => '#' + hx(a).map((v, i) => Math.round(v * (1 - t) + hx(b)[i] * t).toString(16).padStart(2, '0')).join('')
export const C = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`
export const E = (x, y, rx, ry) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`
export const R = (x, y, w, h, r = 0) => `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${-(w - 2 * r)}q${-r} 0 ${-r} ${-r}v${-(h - 2 * r)}q0 ${-r} ${r} ${-r}Z`
let uid = 0
/** Formas com luz em cima à esquerda e sombra embaixo à direita, calculadas da própria forma. */
export function draw(list, [m, a, g = '#7CF5D6'], o = {}) {
  const line = o.line ?? 5, dim = o.dim ?? 0
  const base = { m, a, g, d: mix(m, INK, .45), l: mix(m, '#FFFFFF', .35), s: '#8C93AB', t: '#4A4F68', k: '#1B1730', w: '#F4F1FF', r: '#E8475A', y: '#FFC93C', b: '#B5673A' }
  return list.map(([c, d, x = {}]) => {
    if (c === '-') return `<path d="${d}" fill="none" stroke="${x.c ? (base[x.c] ?? x.c) : INK}" stroke-width="${x.w ?? line * .7}" opacity="${x.o ?? 1}"/>`
    let f = base[c] ?? c
    if (dim) f = mix(f, INK, dim)
    if (c === 'g' || x.flat) return `<path d="${d}" fill="${f}" ${x.nl ? '' : `stroke="${INK}" stroke-width="${x.w ?? line}"`} opacity="${x.o ?? 1}"/>` + (c === 'g' && !dim ? `<path d="${d}" fill="${f}" opacity=".5" filter="url(#glow)"/>` : '')
    const id = `c${++uid}`, e = x.e ?? o.edge ?? 6
    const sh = mix(f, '#1A0F45', .36), li = mix(f, '#FFFFFF', .42)
    return `<clipPath id="${id}"><path d="${d}"/></clipPath><clipPath id="${id}b" clip-path="url(#${id})"><path d="${d}" transform="translate(${-e} ${-e * 1.15})"/></clipPath>` +
      `<path d="${d}" fill="${sh}"/><g clip-path="url(#${id}b)"><path d="${d}" fill="${li}"/><path d="${d}" fill="${f}" transform="translate(${e * .42} ${e * .5})"/></g>` +
      (x.nl ? '' : `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${x.w ?? line}"/>`)
  }).join('')
}
/** Estilo Holo: casco escuro com contorno aceso. */
export function holo(list, [m, a], o = {}) {
  const col = { m, a, w: '#FFFFFF' }
  return list.map(([c, d, x = {}]) => {
    const k = col[c] ?? m
    if (c === '-') return `<path d="${d}" fill="none" stroke="${col[x.c] ?? m}" stroke-width="${x.w ?? 3}" opacity="${x.o ?? .8}"/>`
    if (x.solid) return `<path d="${d}" fill="${k}" opacity=".7" filter="url(#glow)"/><path d="${d}" fill="${mix(k, '#FFFFFF', .45)}"/>`
    return `<path d="${d}" fill="none" stroke="${k}" stroke-width="9" opacity=".55" filter="url(#glow)"/><path d="${d}" fill="${mix(k, '#0E0A22', o.dim ? .9 : .8)}"/><path d="${d}" fill="none" stroke="${o.dim ? mix(k, INK, .4) : k}" stroke-width="4"/>`
  }).join('')
}
export const at = (x, y, s, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})">${s}</g>`
export const defs = `<defs><filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="7"/></filter></defs>`
