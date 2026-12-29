import type { ClassId } from './classes'
import { PILOTS, type Pilot } from './pilots'
import { PART_REFS, parsePartRef, SETS, type PartRef, type StatId } from './sets'
import type { GameText } from './text'
import { WEAPON_IDS, WEAPONS, type MountId, type WeaponId } from './weapons'

interface PackInfo {
  readonly label: GameText
  readonly text: GameText
}

export interface PilotPack extends PackInfo {
  /** 'geral' ou o poder de quem sai. É o código que o banco recebe. */
  readonly id: 'geral' | ClassId
}

/** Universos de pilotos: qualquer anime, com as mesmas chances de raridade. */
export const PILOT_PACKS: readonly PilotPack[] = [
  { id: 'geral', label: { pt: 'Multiverso', en: 'Multiverse' }, text: { pt: 'Pode saltar qualquer piloto do jogo.', en: 'Any pilot in the game can leap out.' } },
  { id: 'ataque', label: { pt: 'Ataque', en: 'Attack' }, text: { pt: 'Quem resolve no soco.', en: 'The ones who settle it with a punch.' } },
  { id: 'resistencia', label: { pt: 'Defesa', en: 'Defense' }, text: { pt: 'Quem aguenta apanhar em pé.', en: 'The ones who take a beating standing up.' } },
  { id: 'velocidade', label: { pt: 'Velocidade', en: 'Speed' }, text: { pt: 'Quem bate antes de você piscar.', en: 'The ones who hit before you blink.' } },
  { id: 'laser', label: { pt: 'Laser', en: 'Laser' }, text: { pt: 'Quem acerta de longe.', en: 'The ones who hit from afar.' } },
  { id: 'magia', label: { pt: 'Magia', en: 'Magic' }, text: { pt: 'Quem acerta a arena inteira.', en: 'The ones who hit the whole arena.' } },
  { id: 'maldicao', label: { pt: 'Maldição', en: 'Curse' }, text: { pt: 'Quem machuca aos poucos.', en: 'The ones who hurt bit by bit.' } },
  { id: 'cura', label: { pt: 'Cura', en: 'Healing' }, text: { pt: 'Quem remenda o robô no meio da briga.', en: 'The ones who patch the mecha mid-fight.' } },
  { id: 'caos', label: { pt: 'Caos', en: 'Chaos' }, text: { pt: 'Nem eles sabem o que vai acontecer.', en: 'Not even they know what comes next.' } },
]

export const pilotsOfPack = (id: PilotPack['id']): readonly Pilot[] => (id === 'geral' ? PILOTS : PILOTS.filter(({ classId }) => classId === id))

export interface PartPack extends PackInfo {
  readonly id: 'geral' | 'ataque' | 'defesa' | 'velocidade'
  /** Atributos que a peça precisa ter para sair daqui. Vazio aceita todas. */
  readonly stats: readonly StatId[]
}

/** Caixas de peças: qualquer set que dê o atributo prometido. */
export const PART_PACKS: readonly PartPack[] = [
  { id: 'geral', stats: [], label: { pt: 'Caixa geral', en: 'General box' }, text: { pt: 'Pode sair qualquer peça do jogo.', en: 'Any part in the game can come out.' } },
  { id: 'ataque', stats: ['damage'], label: { pt: 'Caixa de ataque', en: 'Attack box' }, text: { pt: 'Só peças que dão Força.', en: 'Only parts that give Power.' } },
  { id: 'defesa', stats: ['hp'], label: { pt: 'Caixa de defesa', en: 'Defense box' }, text: { pt: 'Só peças que dão Casco.', en: 'Only parts that give Hull.' } },
  { id: 'velocidade', stats: ['haste', 'dodge'], label: { pt: 'Caixa de velocidade', en: 'Speed box' }, text: { pt: 'Só peças que dão Ritmo ou Esquiva.', en: 'Only parts that give Tempo or Dodge.' } },
]

export interface WeaponPack extends PackInfo {
  /** 'geral' ou onde a arma se prende. */
  readonly id: 'geral' | MountId
}

/** Caixas de armas: as mesmas chances de raridade dos pilotos. */
export const WEAPON_PACKS: readonly WeaponPack[] = [
  { id: 'geral', label: { pt: 'Arsenal', en: 'Arsenal' }, text: { pt: 'Pode sair qualquer arma do jogo.', en: 'Any weapon in the game can come out.' } },
  { id: 'mao', label: { pt: 'Armas de mão', en: 'Hand weapons' }, text: { pt: 'Lâminas, canos e escudos.', en: 'Blades, barrels and shields.' } },
  { id: 'costas', label: { pt: 'Armas de costas', en: 'Back weapons' }, text: { pt: 'O que atira, voa ou conserta por cima do ombro.', en: 'Whatever shoots, flies or repairs over the shoulder.' } },
  { id: 'base', label: { pt: 'Armas de base', en: 'Base weapons' }, text: { pt: 'O que empurra, derruba ou segura no chão.', en: 'Whatever pushes, topples or holds the ground.' } },
]

export const weaponsOfPack = (id: WeaponPack['id']): readonly WeaponId[] => WEAPON_IDS.filter((weapon) => id === 'geral' || WEAPONS[weapon].mount === id)

/** Caixa que cada ciclo rende: pilotos, uma peça e uma arma. Não está à venda. */
export const CYCLE_PACK = { label: { pt: 'Caixa do ciclo', en: 'Cycle box' }, text: { pt: 'Pilotos, uma peça e uma arma, de graça a cada ciclo.', en: 'Pilots, a part and a weapon, free every cycle.' } } as const satisfies PackInfo

/** Um universo ou uma caixa, do jeito que o banco conhece. */
export type PackRef =
  | { readonly kind: 'piloto'; readonly pack: PilotPack['id'] }
  | { readonly kind: 'peca'; readonly pack: PartPack['id'] }
  | { readonly kind: 'arma'; readonly pack: WeaponPack['id'] }
  | { readonly kind: 'ciclo'; readonly pack: 'geral' }

/** Peso de cada peça na caixa: os pontos que ela tem nos atributos prometidos. */
export function partWeights({ stats }: PartPack): { ref: PartRef; weight: number }[] {
  return PART_REFS.flatMap((ref) => {
    const parsed = parsePartRef(ref)
    if (!parsed) return []
    const weight = stats.length === 0 ? 1 : stats.reduce((sum, stat) => sum + (SETS[parsed.setId].stats[stat] ?? 0), 0)
    return weight > 0 ? [{ ref, weight }] : []
  })
}
