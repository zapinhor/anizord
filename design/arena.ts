import { CUP } from '../src/data/cup'
import { RARITIES } from '../src/data/rarities'
import { MOUNT_LABELS, WEAPON_IDS, WEAPONS } from '../src/data/weapons'
import { cupBuild } from '../src/game/cup-build'
import { setsOf } from '../src/render/battle/rig'
import { robotSvg, weaponSvg } from '../src/render/svg'
import { button, coin, DISPLAY, page, PANEL, phone, phoneNav, phoneTop, STAGE } from './kit'

/** Pranchetas da arena: armas, luta de ranking, campeonato e palpites. */
const rivalOf = (league: number, round: number) => {
  const rival = CUP[league]?.rivals[round]
  if (!rival) throw new Error(`Rival fora do campeonato: ${league}, ${round}`)
  return { name: rival.name.pt, build: cupBuild(rival) }
}
const robot = ({ name, build }: ReturnType<typeof rivalOf>, size: number, flip = false) =>
  `<div style="${flip ? 'transform: scaleX(-1); ' : ''}display: flex; justify-content: center">${robotSvg(setsOf(build.parts), `width="${size}" height="${size}" role="img" aria-label="${name}"`, build.weapons)}</div>`
const [mine, rival] = [rivalOf(0, 2), rivalOf(1, 0)]
const steps = (done: number, total: number) =>
  `<div style="display: grid; grid-template-columns: repeat(${total}, 1fr); gap: 6px">${Array.from({ length: total }, (_, index) => `<span style="height: 14px; border-radius: 5px; background: ${index < done ? '#FFC01C' : '#0D0916'}"></span>`).join('')}</div>`
const versus = `<div style="position: relative; ${STAGE}; border-bottom: 3px solid #0D0916; display: grid; grid-template-columns: 1fr 1fr">${robot(mine, 172)}${robot(rival, 172, true)}<span style="position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%) rotate(-6deg); background: #FF5924; color: #181324; border: 4px solid #0D0916; border-radius: 12px; padding: 0 12px; ${DISPLAY}; font-size: 34px">VS</span></div>`

const weapons = page('Anizord: 41 armas', 1280, 1060, `padding: 32px; display: flex; flex-direction: column; gap: 18px">
<h1 style="margin: 0; ${DISPLAY}; font-size: 34px; line-height: 1.1">${WEAPON_IDS.length} armas: elas decidem a luta</h1>
<div style="display: grid; grid-template-columns: repeat(9, minmax(0, 1fr)); gap: 14px 11px">
${WEAPON_IDS.map((id) => `<div style="${PANEL}; overflow: hidden"><div style="${STAGE}; border-bottom: 3px solid #0D0916; display: flex; justify-content: center; padding: 4px 0">${weaponSvg(id, null, 'width="100" height="100" aria-hidden="true"')}</div><div style="padding: 4px 8px 6px; line-height: 1.15"><b style="font-size: 16px">${WEAPONS[id].label.pt}</b><br><span style="color: #C9BBC6; font-size: 14px">${MOUNT_LABELS[WEAPONS[id].mount].pt}, ${RARITIES[WEAPONS[id].rarity].label.pt.toLowerCase()}</span></div></div>`).join('\n')}
</div>`)

const ranked = phone('Anizord: luta de ranking', `${phoneTop('Lutar')}
<main style="flex: 1; min-height: 0; overflow: hidden; padding: 0 16px; display: flex; flex-direction: column; gap: 14px"><section style="${PANEL}; overflow: hidden">${versus}<div style="padding: 10px 14px; display: flex; justify-content: space-between; line-height: 1.2"><span><span style="color: #C9BBC6">Seu robô</span><br><b style="font-size: 19px">Mecha Pipoca</b></span><span style="text-align: right"><span style="color: #C9BBC6">Próximo rival</span><br><b style="font-size: 19px">${rival.name}</b></span></div>
<div style="padding: 14px; border-top: 3px solid #0D0916; display: flex; flex-direction: column; gap: 14px">${button('Lutar!', '#FFC01C')}<div style="display: flex; align-items: center; justify-content: space-between"><b>Trocar rival</b>${coin('15')}</div><div style="display: flex; justify-content: space-between"><b style="font-size: 18px">Vitórias seguidas: 3</b><span style="color: #C9BBC6">Recorde: 7</span></div>${steps(3, 5)}<span style="color: #FFC01C">A cada 5 seguidas, uma coroa.</span></div></section>
<section style="${PANEL}; padding: 14px"><h2 style="margin: 0 0 4px; ${DISPLAY}; font-size: 22px">Defesa</h2><p style="margin: 0; color: #C9BBC6">Quem luta contra o seu robô e perde deixa moedas para você.</p><b style="color: #FFC01C">Neste ciclo: 2 vitórias, 12 moedas</b></section></main>
${phoneNav('Lutar')}`)

const league = CUP[1]
if (!league) throw new Error('liga sem dados')
const cup = phone('Anizord: campeonato', `${phoneTop('Campeonato')}
<main style="flex: 1; min-height: 0; overflow: hidden; padding: 0 16px; display: flex; flex-direction: column; gap: 14px"><section style="${PANEL}; padding: 14px; display: flex; flex-direction: column; gap: 10px"><h2 style="margin: 0; ${DISPLAY}; font-size: 30px; line-height: 1.1">${league.name.pt}</h2><b>Luta 2 de ${league.rivals.length}</b>${steps(1, league.rivals.length)}${button('Próxima luta', '#FFC01C')}<div style="display: flex; justify-content: space-between"><span>Entradas de hoje: 2 de 3</span><span style="color: #FFC01C">${league.coins} moedas por vitória</span></div></section>
<div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px">${league.rivals.map((_, index) => {
  const one = rivalOf(1, index)
  return `<section style="${PANEL}; overflow: hidden; ${index === 1 ? 'outline: 4px solid #FFC01C' : ''}"><div style="position: relative; ${STAGE}; border-bottom: 3px solid #0D0916"><div style="opacity: ${index < 1 ? 0.35 : 1}">${robot(one, 164, true)}</div><span style="position: absolute; left: 8px; top: 8px; background: #181324; border-radius: 7px; padding: 0 9px; font-weight: 700">${index + 1}</span>${index < 2 ? `<span style="position: absolute; right: 8px; top: 8px; background: ${index ? '#FFC01C' : '#53FFDF'}; color: #181324; border: 2px solid #0D0916; border-radius: 7px; padding: 0 8px; font-weight: 700">${index ? 'Agora' : 'Vencido'}</span>` : ''}</div><p style="margin: 0; padding: 6px; text-align: center; font-size: 17px; font-weight: 700">${one.name}</p></section>`
}).join('')}</div></main>
${phoneNav('Menu')}`)

const pick = (name: string, hull: string, attack: string, picked: boolean) =>
  `<section style="${PANEL}; padding: 12px; display: flex; flex-direction: column; gap: 8px; ${picked ? 'outline: 4px solid #FFC01C' : ''}"><h3 style="margin: 0; ${DISPLAY}; font-size: 21px; line-height: 1.1">${name}</h3><span style="color: #53FFDF">Casco: ${hull}</span><span style="color: #FFC01C">Ataque: ${attack}</span>${button(picked ? 'Seu palpite' : 'Este vence', picked ? '#FFC01C' : '#FF5924', '#181324', 'padding: 0 6px')}</section>`
const guesses = phone('Anizord: palpites', `${phoneTop('Palpites')}
<main style="flex: 1; min-height: 0; overflow: hidden; padding: 0 16px; display: flex; flex-direction: column; gap: 14px"><p style="margin: 0; color: #C9BBC6">Acertou quem vence? Uma arma sua fica até 3% mais forte.</p><section style="${PANEL}; overflow: hidden">${versus}</section><h2 style="margin: 0; ${DISPLAY}; font-size: 24px">Quem vence?</h2><div style="display: grid; grid-template-columns: 1fr 1fr; gap: 12px">${pick(mine.name, '1.617', '63', true)}${pick(rival.name, '1.953', '44', false)}</div><h2 style="margin: 0; ${DISPLAY}; font-size: 24px">Qual arma vai afinar?</h2><div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px">${(['serra', 'lanca', 'torreta'] as const).map((id, index) => `<div style="${PANEL}; overflow: hidden; ${index === 0 ? 'outline: 4px solid #53FFDF' : ''}"><div style="position: relative; ${STAGE}; display: flex; justify-content: center">${weaponSvg(id, null, 'width="100" height="100" aria-hidden="true"')}${index === 0 ? '<span style="position: absolute; left: 6px; top: 6px; background: #FFC01C; color: #181324; border: 2px solid #0D0916; border-radius: 6px; padding: 0 6px; font-weight: 700">+4%</span>' : ''}</div><p style="margin: 0; padding: 4px; text-align: center; font-weight: 700">${WEAPONS[id].label.pt}</p></div>`).join('')}</div></main>
${phoneNav('Menu')}`)

export const arenaBoards = { Armas: weapons, LutaRanking: ranked, Campeonato: cup, Palpites: guesses }
