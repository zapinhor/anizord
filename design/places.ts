import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MEDAL_GROUPS } from '../src/data/medals'
import { PILOT_PACKS } from '../src/data/packs'
import { POSTS, type Post } from '../src/data/posts'
import { SETS } from '../src/data/sets'
import { SLOT_LABELS } from '../src/data/slots'
import { STICKER_IDS, type StickerId } from '../src/data/stickers'
import { GALAXIES, galaxySvg, skySvg, type UniverseId } from '../src/render/galaxy'
import { robotSvg } from '../src/render/svg'
import { MERCHANT_SETS } from '../src/ui/merchant'
import { PostScene } from '../src/ui/post-scene'
import { StickerArt } from '../src/ui/sticker'
import { button, DISPLAY, icon, mixed, page, PANEL, phone, phoneNav, phoneTop, picture, STAGE } from './kit'

/** Universo com cartas de costas: as fotos dos pilotos ficam só no jogo. */
const universe = (id: UniverseId, label: string) => {
  const { tones, core, tilt } = GALAXIES[id]
  const light = tones[3]
  const heart = core === 'buraco' ? `radial-gradient(closest-side, #0B0713 52%, ${light} 53% 82%, transparent 83%)` : `radial-gradient(closest-side, #fff 34%, #FFF0D2 35% 52%, ${light} 53% 82%, transparent 83%)`
  const leaping = ([[8, 44, -17, 62], [122, 40, 19, 62], [58, 8, 4, 78]] as const)
    .map(([left, top, turn, width]) => `<span style="position: absolute; left: ${left}px; top: ${top}px; width: ${width}px; height: ${width * 1.5}px; box-sizing: border-box; transform: rotate(${turn}deg); background: ${light}; border: 4px solid #0D0916; border-radius: 8px"></span>`)
    .join('')
  return `<div style="position: relative; width: 192px; height: 270px"><div style="position: absolute; left: 0; right: 0; top: 58px; bottom: 0; overflow: hidden; border: 4px solid #0D0916; border-radius: 10px">${picture(skySvg(id), 'left: 0; top: 0; width: 100%; height: 100%; object-fit: cover')}${picture(galaxySvg(id), `left: -21px; top: -18px; width: 226px; height: 226px; transform: rotate(${tilt}deg) scaleY(0.44)`)}</div>${leaping}<span style="position: absolute; left: 66px; top: 125px; width: 60px; height: 60px; background: ${heart}"></span><span style="position: absolute; left: 0; right: 0; bottom: 0; height: 36px; display: flex; align-items: center; justify-content: center; background: #0D0916; border-radius: 0 0 10px 10px; ${DISPLAY}; font-size: 24px; text-transform: uppercase">${label}</span></div>`
}
const universes = page('Anizord: universos', 1280, 800, `padding: 36px 56px; display: flex; flex-direction: column; gap: 28px">
<div><h1 style="margin: 0; ${DISPLAY}; font-size: 34px; line-height: 1.1">Universos</h1><p style="margin: 4px 0 0; color: #C9BBC6">Um para cada poder e o Multiverso com todos. As cartas pulam para fora da galáxia.</p></div>
<div style="display: grid; grid-template-columns: repeat(5, 192px); justify-content: space-between; row-gap: 32px">${PILOT_PACKS.map(({ id, label }) => universe(id, label.pt)).join('')}</div>`)

const sceneOf = (id: Post['id']) => renderToStaticMarkup(createElement(PostScene, { id })).replace('<svg', '<svg width="352" height="198" style="display: block"')
const progress = (percent: number) => `<div style="height: 16px; border-radius: 8px; background: #0D0916; overflow: hidden"><div style="width: ${percent}%; height: 16px; background: #FF8FD8"></div></div>`
const posts = phone('Anizord: postos', `${phoneTop('Postos')}
<main style="flex: 1; min-height: 0; overflow: hidden; padding: 0 16px; display: flex; flex-direction: column; gap: 14px"><p style="margin: 0; color: #C9BBC6">Cada piloto no posto junta pontos por ciclo. Barra cheia vira prêmio.</p>${POSTS.map((post, index) => `<section style="${PANEL}; flex: none; overflow: hidden"><div style="position: relative">${sceneOf(post.id)}<h2 style="position: absolute; left: 10px; top: 10px; margin: 0; padding: 3px 12px; background: #FFF0D2; color: #181324; border: 3px solid #0D0916; border-radius: 8px; ${DISPLAY}; font-size: 21px">${post.name.pt}</h2></div><div style="padding: 12px 14px; display: flex; flex-direction: column; gap: 8px">${progress([75, 40, 15][index] ?? 0)}<div style="display: flex; justify-content: space-between"><span>${post.goal} pontos</span><span style="color: #FFC01C">${['Caixa geral', 'Multiverso', 'Coringa'][index]}</span></div></div></section>`).join('')}</main>
${phoneNav('Menu')}`)

const offers = [['guardiao', 'cabeca', '150'], ['relampago', 'pernas', '150'], ['farol', 'tronco', '290'], ['espectro', 'bracoEsquerdo', '150']] as const
const scrapyard = phone('Anizord: sucataria', `${phoneTop('Sucataria')}
<main style="flex: 1; min-height: 0; overflow: hidden; padding: 0 16px; display: flex; flex-direction: column; gap: 14px"><section style="${STAGE}; border: 3px solid #0D0916; border-radius: 14px; color: #181324; display: flex; align-items: center; gap: 6px; padding: 8px 12px 0 4px">${robotSvg(MERCHANT_SETS, 'width="176" height="176" role="img" aria-label="Robô vendedor feito de sucata"')}<div style="display: flex; flex-direction: column; gap: 8px"><h2 style="margin: 0; ${DISPLAY}; font-size: 23px">Zé Rebimboca</h2><p style="margin: 0; padding: 10px 12px; background: #fff; border: 3px solid #0D0916; border-radius: 12px; font-weight: 700">Caiu de um caminhão. O caminhão era meu.</p></div></section><p style="margin: 0; color: #FFC01C">Carga nova em 1h 21min</p><div style="display: grid; grid-template-columns: 1fr 1fr; gap: 14px">${offers.map(([set, slot, price]) => `<section style="${PANEL}; padding: 12px; display: flex; flex-direction: column; align-items: center; gap: 8px">${icon(set, slot, 104)}<h3 style="margin: 0; font-size: 16px; font-weight: 700; text-align: center">${SLOT_LABELS[slot].pt} ${SETS[set].label.pt}</h3>${button(`Comprar por ${price}`, '#FFC01C', '#181324', 'min-height: 44px; width: 100%; box-sizing: border-box; padding: 0 6px; font-size: 16px')}</section>`).join('')}</div></main>
${phoneNav('Menu')}`)

const tiers = [['Bronze', '#D98A4B'], ['Prata', '#DCE5F0'], ['Ouro', '#FFC01C'], ['Diamante', '#53FFDF']] as const
const profile = phone('Anizord: perfil', `${phoneTop('Perfil')}
<main style="flex: 1; min-height: 0; overflow: hidden; padding: 4px 16px 0; display: flex; flex-direction: column; gap: 16px"><section style="background: #302640; border: 3px solid #53FFDF; outline: 3px solid #FF5FBF; outline-offset: 2px; border-radius: 14px; padding: 16px"><h2 style="margin: 0; ${DISPLAY}; font-size: 30px; color: #53FFDF">PilotoTeste</h2><p style="margin: 4px 0 0">Coleciono robôs com cara de geladeira.</p></section><section style="background: #7A1E16; border: 3px solid #0D0916; border-radius: 14px; padding: 12px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px">${(['guardiao', 'farol', 'relampago', 'curinga', 'campanario', 'socorro'] as const).map((set, index) => icon(set, index % 2 ? 'tronco' : 'cabeca', 96)).join('')}</section><section style="${STAGE}; border: 3px solid #0D0916; border-radius: 14px; display: flex; justify-content: center">${robotSvg(mixed, 'width="150" height="150" role="img" aria-label="Mecha do jogador"')}</section><section style="${PANEL}; padding: 12px 14px"><h2 style="margin: 0 0 8px; ${DISPLAY}; font-size: 21px">Medalhas</h2><div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px 14px">${tiers.map(([tier, color], index) => `<span>${MEDAL_GROUPS[(['cartas', 'lendarios', 'trocas', 'especiais'] as const)[index] ?? 'cartas'].name.pt}<br><b style="color: ${color}">${tier}</b></span>`).join('')}</div></section></main>
${phoneNav('Menu')}`)

const sticker = (id: StickerId, width: number) => renderToStaticMarkup(createElement(StickerArt, { id })).replace('<svg', `<svg width="${width}" height="${Math.round(width * 0.643)}"`).replaceAll('var(--font-display)', "'Barlow Condensed', sans-serif")
const bubble = (text: string, mine: boolean) => `<p style="margin: 0; align-self: ${mine ? 'flex-end' : 'flex-start'}; max-width: 260px; padding: 10px 14px; background: ${mine ? '#53FFDF' : '#FFF0D2'}; color: #181324; border: 3px solid #0D0916; border-radius: 14px; font-size: 17px">${text}</p>`
const chat = phone('Anizord: amigos', `${phoneTop('Amigos')}
<main style="flex: 1; min-height: 0; overflow: hidden; padding: 0 16px 16px; display: flex; flex-direction: column; gap: 14px"><section style="${PANEL}; flex: 1; padding: 14px; display: flex; flex-direction: column; gap: 12px"><div style="display: flex; justify-content: space-between; align-items: center"><h2 style="margin: 0; ${DISPLAY}; font-size: 23px">Bolacha</h2>${button('Propor troca', '#FFC01C', '#181324', 'min-height: 44px; font-size: 16px')}</div>${bubble('Oi! Vi que você tem um Perfurador repetido. Troca comigo?', false)}<div>${sticker(STICKER_IDS[0], 140)}</div>${bubble('Troco sim!', true)}<div style="align-self: flex-end">${sticker('fechado', 140)}</div></section><section style="${PANEL}; padding: 10px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; justify-items: center">${STICKER_IDS.slice(0, 8).map((id) => sticker(id, 76)).join('')}</section></main>
${phoneNav('Menu')}`)

export const placeBoards = { Universos: universes, Postos: posts, Sucataria: scrapyard, Perfil: profile, Amigos: chat }
