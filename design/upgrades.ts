import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { RULES } from '../src/data/economy'
import { KIT_IDS, KITS, type KitId } from '../src/data/kits'
import { OPPONENTS } from '../src/data/opponents'
import { PERK_IDS, PERKS } from '../src/data/prestige'
import { WEAPONS, type WeaponId } from '../src/data/weapons'
import { opponentBuild } from '../src/game/opponent-build'
import { setsOf } from '../src/render/battle/rig'
import { robotSvg, weaponSvg } from '../src/render/svg'
import { KitArt } from '../src/ui/kit-art'
import { button, coin, DISPLAY, PANEL, phone, phoneNav, phoneTop, STAGE } from './kit'

/** Pranchetas do que melhora para sempre: kits de ferramentas e prestígio. */
const kitArt = (kit: KitId, size: number) => renderToStaticMarkup(createElement(KitArt, { kit })).replace('<svg', `<svg width="${size}" height="${Math.round((size * 112) / 120)}"`)
const steps = (done: number, total: number, color: string) =>
  `<div style="display: grid; grid-template-columns: repeat(${total}, 1fr); gap: 5px">${Array.from({ length: total }, (_, index) => `<span style="height: 11px; border-radius: 4px; background: ${index < done ? color : '#0D0916'}"></span>`).join('')}</div>`

const box = (kit: KitId, count: number, chosen: boolean) =>
  `<section style="${PANEL}; overflow: hidden; display: flex; ${chosen ? 'outline: 4px solid #FFC01C' : ''}"><div style="${STAGE}; width: 104px; flex: none; border-right: 3px solid #0D0916; display: flex; align-items: center; justify-content: center">${kitArt(kit, 78)}</div><div style="flex: 1; padding: 10px 12px; display: flex; flex-direction: column; gap: 3px"><h2 style="margin: 0; ${DISPLAY}; font-size: 21px; line-height: 1.1">${KITS[kit].label.pt}</h2><span style="color: #C9BBC6; line-height: 1.2">${KITS[kit].text.pt}</span><div style="display: flex; align-items: center; justify-content: space-between"><b>Você tem ${count}</b>${coin(String(RULES.kitPrice))}</div></div></section>`
const weapon = (id: WeaponId, tune: number, chosen: boolean) =>
  `<div style="${PANEL}; overflow: hidden; ${chosen ? 'outline: 4px solid #53FFDF' : ''}"><div style="position: relative; ${STAGE}; border-bottom: 3px solid #0D0916; display: flex; justify-content: center">${weaponSvg(id, null, 'width="106" height="106" aria-hidden="true"')}${tune > 0 ? `<b style="position: absolute; left: 7px; top: 7px; padding: 0 6px; border: 2px solid #0D0916; border-radius: 6px; background: #FFC01C; color: #181324">+${tune}%</b>` : ''}</div><b style="display: block; padding: 6px 10px">${WEAPONS[id].label.pt}</b></div>`
const kits = phone('Anizord: kits', `${phoneTop('Kits')}
<main style="flex: 1; min-height: 0; overflow: hidden; padding: 4px 16px 0; display: flex; flex-direction: column; gap: 11px"><p style="margin: 0; color: #C9BBC6">Cada kit deixa uma carta ${RULES.kitStep}% melhor para sempre, até ${RULES.maxTune}%.</p>${KIT_IDS.map((kit, index) => box(kit, 4 - index, index === 0)).join('')}
<h2 style="margin: 0; ${DISPLAY}; font-size: 24px">Em qual carta?</h2><div style="display: grid; grid-template-columns: 1fr 1fr; gap: 13px">${weapon('espada', 8, true)}${weapon('lanca', 0, false)}</div>${button('Usar 1 kit', '#FFC01C')}</main>
${phoneNav('Menu')}`)

const [first] = OPPONENTS
if (!first) throw new Error('campanha vazia')
const hero = opponentBuild(first)
const levels: Partial<Record<(typeof PERK_IDS)[number], number>> = { mao: 3, casco: 2, renda: 1 }
const prestige = phone('Anizord: prestígio', `${phoneTop('Prestígio')}
<main style="flex: 1; min-height: 0; overflow: hidden; padding: 4px 16px 0; display: flex; flex-direction: column; gap: 13px"><section style="${STAGE}; border: 3px solid #0D0916; border-radius: 16px; display: flex; align-items: center; justify-content: space-between; padding: 0 14px"><h2 style="margin: 0; transform: rotate(-2deg); border: 4px solid #0D0916; border-radius: 12px; background: #FFC01C; color: #181324; padding: 2px 14px; ${DISPLAY}; font-size: 27px">Prestígio 2</h2>${robotSvg(setsOf(hero.parts), 'width="134" height="134" role="img" aria-label="Robô do jogador"', hero.weapons)}</section>
<section style="${PANEL}; padding: 13px; display: flex; flex-direction: column; gap: 9px"><b>Campanha: ${OPPONENTS.length} de ${OPPONENTS.length} fases</b>${steps(OPPONENTS.length, OPPONENTS.length, '#53FFDF')}<span style="color: #C9BBC6; line-height: 1.25">Só a campanha recomeça. Cartas, moedas e troféus ficam.</span>${button('Recomeçar a campanha', '#FFC01C')}</section>
<h2 style="margin: 0; ${DISPLAY}; font-size: 24px">Melhorias permanentes</h2><div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px">${PERK_IDS.slice(0, 6).map((id) => {
  const level = levels[id] ?? 0
  return `<section style="${PANEL}; padding: 10px 12px; display: flex; flex-direction: column; gap: 7px"><b style="line-height: 1.15">${PERKS[id].label.pt}</b>${steps(level, RULES.perkMax, '#FFC01C')}<b style="color: ${level > 0 ? '#53FFDF' : '#C9BBC6'}">+${level * PERKS[id].step}%</b></section>`
}).join('')}</div></main>
${phoneNav('Menu')}`)

export const upgradeBoards = { Kits: kits, Prestigio: prestige }
