import { mkdirSync, writeFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { EDITION_IDS, EDITIONS, skinOf, type EditionId } from '../src/data/editions'
import { ROMAN } from '../src/data/levels'
import { SET_IDS, SETS, type SetId } from '../src/data/sets'
import { SLOT_IDS, SLOT_LABELS, type SlotId } from '../src/data/slots'
import { effectSvg } from '../src/render/card-effect'
import { FRAME_COLORS, frameSvg, type FrameId } from '../src/render/card-frame'
import { partSvg, robotSvg, wholeSet } from '../src/render/svg'
import { JokerArt } from '../src/ui/joker-art'

/** Gera as pranchetas do canvas "Anizord: robôs e telas" com o mesmo desenho do jogo. */
const out = process.argv[2]
if (!out) throw new Error('Uso: npx tsx design/boards.ts <pasta>')
mkdirSync(`${out}/project`, { recursive: true })

const DISPLAY = `font-family: 'Barlow Condensed', 'Arial Narrow', sans-serif; font-weight: 700; letter-spacing: .01em`
const PANEL = 'background: #302640; border: 3px solid #0D0916; border-radius: 14px; box-shadow: 0 5px 0 #0D0916'
const mixed: Readonly<Record<SlotId, SetId>> = { cabeca: 'farol', tronco: 'guardiao', bracoDireito: 'curinga', bracoEsquerdo: 'relampago', pernas: 'espectro' }

/** Fundo claro com retícula: no escuro o contorno do robô some. */
const STAGE = 'background: radial-gradient(circle, #E9CFA6 1.6px, transparent 2px) 0 0 / 11px 11px, #FFF0D2'

const page = (title: string, w: number, h: number, body: string) => `<!doctype html>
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
const icon = (set: SetId, slot: SlotId, size: number) => partSvg(set, slot, `width="${size}" height="${size}" aria-hidden="true" style="${STAGE}; border-radius: 9px; padding: 5px; box-sizing: border-box; justify-self: center"`)
const button = (text: string, color = '#FF5924', ink = '#181324', extra = '') =>
  `<div style="display: flex; align-items: center; justify-content: center; min-height: 48px; padding: 0 18px; background: ${color}; color: ${ink}; border: 3px solid #0D0916; border-radius: 14px; box-shadow: 0 5px 0 #0D0916; font-weight: 700; font-size: 18px; ${extra}">${text}</div>`
const coin = (amount: string) =>
  `<span style="display: inline-flex; align-items: center; gap: 7px; background: #0D0916; border-radius: 99px; padding: 5px 14px 5px 6px; font-weight: 700; font-size: 17px; color: #FFC01C"><svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="9.5" fill="#FFC01C" stroke="#8A5B00" stroke-width="2"></circle><path d="M11 6L12.6 9.6L16.4 9.9L13.5 12.4L14.4 16.1L11 14L7.6 16.1L8.5 12.4L5.6 9.9L9.4 9.6Z" fill="#8A5B00"></path></svg>${amount}</span>`
const phone = (title: string, body: string) => page(title, 390, 844, `display: flex; flex-direction: column">\n${body}`)
const phoneTop = (title: string, coins = '1.240') =>
  `<header style="display: flex; justify-content: space-between; align-items: center; padding: 18px 16px 12px"><h1 style="margin: 0; ${DISPLAY}; font-size: 26px; line-height: 1.1">${title}</h1>${coin(coins)}</header>`
const phoneNav = (active: string) =>
  `<nav aria-label="Principal" style="flex: none; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); height: 66px; background: #0D0916; border-top: 3px solid #0D0916">${['Início', 'Oficina', 'Lutar', 'Loja', 'Menu'].map((name) => `<span style="display: flex; align-items: center; justify-content: center; font-size: 15px; font-weight: 700; color: ${name === active ? '#FFC01C' : '#C9BBC6'}">${name}</span>`).join('')}</nav>`

const mechas = page('Anizord: 8 mechas', 1280, 880, `padding: 32px; display: flex; flex-direction: column; gap: 18px">
<h1 style="margin: 0; ${DISPLAY}; font-size: 34px; line-height: 1.1">8 sets, 40 peças, qualquer mistura</h1>
<div style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px">
${SET_IDS.map((set) => `<div style="${PANEL}; padding: 12px 14px; display: flex; flex-direction: column; align-items: center; gap: 2px"><div style="${STAGE}; border-radius: 9px; align-self: stretch; display: flex; justify-content: center">${robotSvg(wholeSet(set), `width="282" height="282" role="img" aria-label="Mecha com o set ${SETS[set].label.pt}"`)}</div><h2 style="margin: 0; ${DISPLAY}; font-size: 19px">${SETS[set].label.pt}</h2><p style="margin: 0; color: #C9BBC6; font-size: 15px; text-align: center">Set completo: ${SETS[set].bonusText.pt}</p></div>`).join('\n')}
</div>`)

const groups: readonly (readonly [string, readonly string[]])[] = [
  ['Coleção', ['Início', 'Oficina', 'Coleção', 'Loja', 'Fusão']],
  ['Jogar', ['Lutar', 'Ranking']],
  ['Comunidade', ['Trocas', 'Leilões']],
]
const home = page('Anizord: início no computador', 1280, 800, `display: grid; grid-template-columns: 232px minmax(0, 1fr)">
<nav aria-label="Principal" style="background: #0D0916; padding: 22px 14px; display: flex; flex-direction: column; gap: 16px"><span style="${DISPLAY}; font-size: 25px; padding: 0 10px">ANIZORD</span>${groups.map(([name, items]) => `<div style="display: flex; flex-direction: column; gap: 3px"><span style="padding: 0 10px; color: #9C8DA0; font-size: 14px">${name}</span>${items.map((item) => `<span style="padding: 9px 12px; border-radius: 11px; font-size: 17px; font-weight: 700; ${item === 'Início' ? 'background: #FF5924; color: #181324' : 'color: #EADFD8'}">${item}</span>`).join('')}</div>`).join('')}</nav>
<div style="padding: 24px 28px; display: grid; grid-template-columns: minmax(0, 1fr) 372px; grid-template-rows: auto minmax(0, 1fr); gap: 20px">
<header style="grid-column: 1 / 3; display: flex; justify-content: space-between; align-items: center"><h1 style="margin: 0; ${DISPLAY}; font-size: 30px">Mecha Pipoca</h1><span style="display: flex; gap: 10px; align-items: center"><span style="font-size: 17px">1.084 troféus</span>${coin('1.240')}</span></header>
<div style="border: 3px solid #0D0916; border-radius: 20px; ${STAGE}; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 14px; padding: 18px">${robotSvg(mixed, 'width="545" height="545" role="img" aria-label="Robô com peças misturadas"')}<div style="display: flex; gap: 14px">${button('Lutar', '#FFC01C', '#181324', 'width: 200px; min-height: 58px; font-size: 24px')}${button('Abrir a Oficina', '#FF5924', '#181324', 'min-height: 58px')}</div></div>
<div style="display: flex; flex-direction: column; gap: 16px">
<section style="${PANEL}; padding: 18px"><h2 style="margin: 0; ${DISPLAY}; font-size: 20px">Ciclo de 4 horas</h2><p style="margin: 4px 0 12px; color: #C9BBC6">Sua coleção rende 86 moedas por ciclo.</p><div style="display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; margin-bottom: 14px">${[1, 1, 0, 0, 0, 0].map((on) => `<span style="height: 14px; border-radius: 5px; background: ${on ? '#53FFDF' : '#0D0916'}"></span>`).join('')}</div>${button('Receber 172 moedas', '#53FFDF', '#181324')}<p style="margin: 14px 0 0; font-size: 15px; color: #C9BBC6">Próximo ciclo em 2h 14min</p></section>
<section style="${PANEL}; padding: 18px"><h2 style="margin: 0 0 8px; ${DISPLAY}; font-size: 20px">Próximo oponente</h2><p style="margin: 0; font-size: 18px; font-weight: 700">Fase 4: Senhor Boleto</p><p style="margin: 2px 0 14px; color: #C9BBC6">"Eu sempre volto no mês que vem."</p>${button('Encarar', '#FF5924')}</section>
<section style="${PANEL}; padding: 18px"><h2 style="margin: 0 0 8px; ${DISPLAY}; font-size: 20px">Piloto novo</h2><p style="margin: 0 0 10px; color: #C9BBC6">Falta 1 vitória.</p><div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px">${[1, 1, 0].map((on) => `<span style="height: 14px; border-radius: 5px; background: ${on ? '#FFC01C' : '#0D0916'}"></span>`).join('')}</div></section>
</div></div>`)

const field = (label: string, value: string) =>
  `<div style="display: flex; flex-direction: column; gap: 5px"><span style="font-size: 16px">${label}</span><span style="display: flex; align-items: center; min-height: 48px; padding: 0 14px; background: #0D0916; border: 3px solid #5B4B6B; border-radius: 12px; font-size: 17px; color: #C9BBC6">${value}</span></div>`
const login = phone('Anizord: entrar', `<div style="height: 268px; ${STAGE}; display: flex; justify-content: center; align-items: flex-end">${robotSvg(wholeSet('perfurador'), 'width="268" height="268" role="img" aria-label="Mecha do set Perfurador"')}</div>
<main style="flex: 1; padding: 20px 20px 24px; display: flex; flex-direction: column; gap: 14px"><div style="display: flex; justify-content: space-between; align-items: center"><h1 style="margin: 0; ${DISPLAY}; font-size: 28px">Entrar</h1><span style="display: flex; background: #0D0916; border-radius: 10px; padding: 4px; font-weight: 700"><span style="background: #FFC01C; color: #181324; border-radius: 7px; padding: 7px 12px">Português</span><span style="padding: 7px 12px">English</span></span></div>${field('E-mail', 'voce@exemplo.com')}${field('Senha', '8 letras ou mais')}${button('Entrar', '#FFC01C', '#181324')}${button('Entrar com o Google', '#FFF0CD', '#181324')}<div style="display: flex; justify-content: space-between; padding-top: 6px"><a href="#">Criar conta</a><a href="#">Jogar sem conta</a></div></main>`)

const shop = phone('Anizord: loja', `${phoneTop('Loja')}
<main style="flex: 1; min-height: 0; overflow: hidden; padding: 0 16px; display: flex; flex-direction: column; gap: 14px"><div style="display: grid; grid-template-columns: 1fr 1fr; background: #0D0916; border-radius: 13px; padding: 4px; text-align: center; font-weight: 700; font-size: 17px"><span style="padding: 10px">Universos</span><span style="padding: 10px; background: #FF5924; color: #181324; border-radius: 10px">Peças</span></div>
<section style="${PANEL}; padding: 14px; display: flex; flex-direction: column; gap: 8px"><h2 style="margin: 0; ${DISPLAY}; font-size: 19px">Caixa misturada</h2><div style="display: grid; grid-template-columns: repeat(3, 1fr)">${(['curinga', 'farol', 'espectro'] as const).map((set, index) => icon(set, (['cabeca', 'bracoEsquerdo', 'tronco'] as const)[index] ?? 'cabeca', 104)).join('')}</div><p style="margin: 0; color: #C9BBC6">3 peças diferentes, de qualquer set.</p>${button('Abrir por 120', '#FFC01C', '#181324')}</section>
<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px">${(['guardiao', 'relampago', 'campanario', 'socorro'] as const).map((set) => `<section style="${PANEL}; padding: 10px; display: flex; flex-direction: column; align-items: center; gap: 4px">${icon(set, 'tronco', 120)}<h3 style="margin: 0; font-size: 17px; font-weight: 700">Caixa ${SETS[set].label.pt}</h3>${button('260', '#FF5924', '#181324', 'min-height: 44px; width: 100%; box-sizing: border-box')}</section>`).join('')}</div></main>
${phoneNav('Loja')}`)

const workshop = phone('Anizord: oficina nova', `${phoneTop('Oficina')}
<div style="flex: none; height: 330px; ${STAGE}; display: flex; justify-content: center">${robotSvg(mixed, 'width="330" height="330" role="img" aria-label="Robô na oficina"')}</div>
<main style="flex: 1; padding: 10px 16px; display: flex; flex-direction: column; gap: 9px"><div style="display: flex; justify-content: space-between"><span>Energia 13 de 17</span><span style="color: #53FFDF">Sincronia: +8%</span></div>${SLOT_IDS.map((slot) => `<div style="background: #302640; border: 2px solid #0D0916; border-radius: 12px; display: grid; grid-template-columns: 52px 1fr auto; align-items: center; gap: 10px; padding: 3px 12px 3px 6px">${icon(mixed[slot], slot, 50)}<span style="line-height: 1.2"><b style="font-size: 16px">${SLOT_LABELS[slot].pt}</b><br><span style="color: #C9BBC6; font-size: 15px">${SETS[mixed[slot]].label.pt}, nível 1</span></span><span style="color: #FFC01C; font-weight: 700">Trocar</span></div>`).join('')}</main>
${phoneNav('Oficina')}`)

const lots = [['relampago', 'pernas', 2, '340', '1h 12min'], ['espectro', 'bracoDireito', 1, '95', '3h 40min'], ['farol', 'cabeca', 3, '1.150', '11h 05min'], ['curinga', 'bracoEsquerdo', 1, '60', '20h 31min']] as const
const auctions = phone('Anizord: leilões', `${phoneTop('Leilões')}
<main style="flex: 1; min-height: 0; overflow: hidden; padding: 0 16px; display: flex; flex-direction: column; gap: 14px">${button('Anunciar um item')}${lots.map(([set, slot, level, price, time]) => `<section style="${PANEL}; padding: 10px 14px; display: grid; grid-template-columns: 92px 1fr; gap: 12px; align-items: center">${icon(set, slot, 92)}<div style="display: flex; flex-direction: column; gap: 5px"><h2 style="margin: 0; font-size: 18px; font-weight: 700; line-height: 1.15">${SLOT_LABELS[slot].pt} ${SETS[set].label.pt}</h2><span style="color: #C9BBC6">Nível ${level}. Termina em ${time}</span><div style="display: flex; justify-content: space-between; align-items: center">${coin(price)}<span style="background: #53FFDF; color: #181324; border-radius: 10px; padding: 9px 14px; font-weight: 700">Dar lance</span></div></div></section>`).join('')}</main>
${phoneNav('Menu')}`)

/** Imagem embutida: cada desenho fica isolado, sem conflito de ids na prancheta. */
const picture = (svg: string, style: string) => `<img alt="" src="data:image/svg+xml,${encodeURIComponent(svg)}" style="position: absolute; ${style}">`
const STAGES: Readonly<Record<EditionId, string>> = { aurora: '#D5F7F0', blindada: '#DCE5F0', magma: '#FFD38A', eclipse: '#E7C6FF' }
const card = (frame: FrameId, art: string, tag: string, name: string, detail: string, edition: EditionId | null) => `<div style="position: relative; width: 176px; height: 264px">
<div style="position: absolute; inset: 4% 6%; overflow: hidden; border-radius: 7px; ${edition ? `background: ${STAGES[edition]}` : STAGE}">${art}<div style="position: absolute; left: 0; right: 0; bottom: 0; min-height: 21%; padding: 4px 9px 7px 14px; box-sizing: border-box; background: #0D0916; border-top: 3px solid ${FRAME_COLORS[frame].base}"><b style="display: block; font-size: 17px; line-height: 1.1">${name}</b><span style="color: #C9BBC6; font-size: 14px">${detail}</span></div></div>
${picture(frameSvg(frame), 'left: -6%; top: -4%; width: 112%; height: 108%')}<span style="position: absolute; top: 7%; ${edition && tag !== 'S' ? 'left' : 'right'}: 9%; padding: 0 6px; background: ${FRAME_COLORS[frame].light}; color: #0D0916; border: 2px solid #0D0916; border-radius: 6px; font-size: 14px; font-weight: 700">${tag}</span></div>`
const partArt = (set: SetId, slot: SlotId, edition: EditionId | null) =>
  `<div style="padding: 16% 6% 0">${partSvg(skinOf(set, edition), slot, 'width="142" height="142" aria-hidden="true"')}</div>${edition ? picture(effectSvg(edition), 'inset: 0; width: 100%; height: 100%') : ''}`
const jokerArt = (edition: EditionId | null) => `<div style="position: absolute; inset: 0 0 20%">${renderToStaticMarkup(createElement(JokerArt, { edition })).replace('<svg', '<svg width="100%" height="100%"')}</div>`
const row = (title: string, text: string, cards: string) =>
  `<section style="display: flex; flex-direction: column; gap: 18px"><div><h2 style="margin: 0; ${DISPLAY}; font-size: 24px">${title}</h2><p style="margin: 2px 0 0; color: #C9BBC6">${text}</p></div><div style="display: grid; grid-template-columns: repeat(5, 176px); gap: 58px">${cards}</div></section>`
const cardsBoard = page('Anizord: cartas', 1280, 1240, `padding: 36px 64px; display: flex; flex-direction: column; gap: 34px">
<h1 style="margin: 0; ${DISPLAY}; font-size: 34px; line-height: 1.1">Cartas: níveis, especiais e coringas</h1>
${row('Níveis I a V', 'A moldura muda com o nível. Os pacotes só trazem nível I.', ([1, 2, 3, 4, 5] as const).map((level) => card(level, partArt('guardiao', 'cabeca', null), `NV ${ROMAN[level - 1]}`, 'Cabeça', 'Guardião', null)).join(''))}
${row('Especiais', 'Não têm nível: mostram S e rendem um valor próprio.', EDITION_IDS.map((edition) => card(edition, partArt('guardiao', 'cabeca', edition), 'S', EDITIONS[edition].label.pt, `Rende ${EDITIONS[edition].partIncome} por ciclo`, edition)).join(''))}
${row('Coringas', 'O comum vale uma cópia. Os outros são raríssimos e só fundem com uma carta do nível exato.', [card('coringa', jokerArt(null), 'Comum', 'Coringa', 'Vale uma cópia', null), ...EDITION_IDS.map((edition) => card(edition, jokerArt(edition), EDITIONS[edition].label.pt, 'Coringa', `Funde com nível ${ROMAN[EDITIONS[edition].level - 1]}`, edition))].join(''))}`)

const boards = { Cartas: cardsBoard, Mechas: mechas, InicioNovo: home, EntrarNovo: login, LojaNova: shop, OficinaNova: workshop, LeiloesNovos: auctions }
for (const [name, html] of Object.entries(boards)) writeFileSync(`${out}/project/${name}.dc.html`, html)
