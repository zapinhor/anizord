import type { SetId } from '../src/data/sets'
import type { SlotId } from '../src/data/slots'
import { partSvg } from '../src/render/svg'

export const DISPLAY = `font-family: 'Barlow Condensed', 'Arial Narrow', sans-serif; font-weight: 700; letter-spacing: .01em`
export const PANEL = 'background: #302640; border: 3px solid #0D0916; border-radius: 14px; box-shadow: 0 5px 0 #0D0916'
export const mixed: Readonly<Record<SlotId, SetId>> = { cabeca: 'farol', tronco: 'guardiao', bracoDireito: 'curinga', bracoEsquerdo: 'relampago', pernas: 'espectro' }

/** Fundo claro com retícula: no escuro o contorno do robô some. */
export const STAGE = 'background: radial-gradient(circle, #E9CFA6 1.6px, transparent 2px) 0 0 / 11px 11px, #FFF0D2'

export const page = (title: string, w: number, h: number, body: string) => `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700&amp;family=Barlow+Semi+Condensed:wght@500;600;700&amp;display=swap">
<style>
body{margin:0}
a{color:#FFC01C}a:hover{color:#FFE08A}
</style>
</helmet>
<div style="width: ${w}px; height: ${h}px; box-sizing: border-box; overflow: hidden; background: #181324; color: #fff; font: 600 16px/1.35 'Barlow Semi Condensed', 'Arial Narrow', sans-serif; ${body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${w},"height":${h}}}'>
class Component extends DCLogic {
renderVals() { return {}; }
}
</script>
</body>
</html>
`
export const icon = (set: SetId, slot: SlotId, size: number) => partSvg(set, slot, `width="${size}" height="${size}" aria-hidden="true" style="${STAGE}; border-radius: 9px; padding: 5px; box-sizing: border-box; justify-self: center"`)
export const button = (text: string, color = '#FF5924', ink = '#181324', extra = '') =>
  `<div style="display: flex; align-items: center; justify-content: center; min-height: 48px; padding: 0 18px; background: ${color}; color: ${ink}; border: 3px solid #0D0916; border-radius: 14px; box-shadow: 0 5px 0 #0D0916; font-weight: 700; font-size: 18px; ${extra}">${text}</div>`
export const coin = (amount: string) =>
  `<span style="display: inline-flex; align-items: center; gap: 7px; background: #0D0916; border-radius: 99px; padding: 5px 14px 5px 6px; font-weight: 700; font-size: 17px; color: #FFC01C"><svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="9.5" fill="#FFC01C" stroke="#8A5B00" stroke-width="2"></circle><path d="M11 6L12.6 9.6L16.4 9.9L13.5 12.4L14.4 16.1L11 14L7.6 16.1L8.5 12.4L5.6 9.9L9.4 9.6Z" fill="#8A5B00"></path></svg>${amount}</span>`
export const phone = (title: string, body: string) => page(title, 390, 844, `display: flex; flex-direction: column">\n${body}`)
export const phoneTop = (title: string, coins = '1.240') =>
  `<header style="display: flex; justify-content: space-between; align-items: center; padding: 18px 16px 12px"><h1 style="margin: 0; ${DISPLAY}; font-size: 26px; line-height: 1.1">${title}</h1>${coin(coins)}</header>`
export const phoneNav = (active: string) =>
  `<nav aria-label="Principal" style="flex: none; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); height: 66px; background: #0D0916; border-top: 3px solid #0D0916">${['Início', 'Oficina', 'Lutar', 'Loja', 'Menu'].map((name) => `<span style="display: flex; align-items: center; justify-content: center; font-size: 15px; font-weight: 700; color: ${name === active ? '#FFC01C' : '#C9BBC6'}">${name}</span>`).join('')}</nav>`

/** Imagem embutida: cada desenho fica isolado, sem conflito de ids na prancheta. */
export const picture = (svg: string, style: string) => `<img alt="" src="data:image/svg+xml,${encodeURIComponent(svg)}" style="position: absolute; ${style}">`
