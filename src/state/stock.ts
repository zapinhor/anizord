import { RULES } from '@/data/economy'
import { CYCLE_PACK, PART_PACKS, PILOT_PACKS, WEAPON_PACKS, type PackRef } from '@/data/packs'
import type { GameText } from '@/data/text'
import type { Stock } from '@/net/types'

export const packKey = ({ kind, pack }: PackRef) => `${kind}:${pack}`

/** A caixa do ciclo vem primeiro, porque é de graça; depois, a ordem da loja. */
const ORDER: readonly string[] = ['ciclo:geral', ...PILOT_PACKS.map(({ id }) => `piloto:${id}`), ...PART_PACKS.map(({ id }) => `peca:${id}`), ...WEAPON_PACKS.map(({ id }) => `arma:${id}`)]

const PACKS_OF = { piloto: PILOT_PACKS, peca: PART_PACKS, arma: WEAPON_PACKS } as const

/** O que está guardado, na ordem da loja. Ignora o que esta versão do site não conhece. */
export const sortStock = (packs: readonly Stock[]): Stock[] =>
  packs.filter((stock) => ORDER.includes(packKey(stock))).sort((a, b) => ORDER.indexOf(packKey(a)) - ORDER.indexOf(packKey(b)))

export const stockTotal = (packs: readonly Stock[]) => packs.reduce((sum, { count }) => sum + count, 0)

export const stockOf = (packs: readonly Stock[], ref: PackRef) => packs.find((stock) => packKey(stock) === packKey(ref))?.count ?? 0

/** Quantos daquele ainda dá para pôr na fila. */
export const leftOf = (packs: readonly Stock[], queue: readonly PackRef[], ref: PackRef) =>
  stockOf(packs, ref) - queue.filter((picked) => packKey(picked) === packKey(ref)).length

/** Fila pronta para quem não escolheu nada: um de cada vez, misturando o que houver, até o limite. */
export function autoQueue(packs: readonly Stock[], limit: number = RULES.packsPerOpening): PackRef[] {
  const queue: PackRef[] = []
  const sorted = sortStock(packs)
  while (queue.length < limit) {
    const round = sorted.filter((stock) => leftOf(packs, queue, stock) > 0).slice(0, limit - queue.length)
    if (round.length === 0) break
    for (const { kind, pack } of round) queue.push({ kind, pack } as PackRef)
  }
  return queue.sort((a, b) => ORDER.indexOf(packKey(a)) - ORDER.indexOf(packKey(b)))
}

/** Fila sem o que já não existe mais: o jogador pode ter aberto em outra aba. */
export function trimQueue(packs: readonly Stock[], queue: readonly PackRef[]): PackRef[] {
  return queue.filter((ref, index) => leftOf(packs, queue.slice(0, index), ref) > 0)
}

/** Pacote escrito pelo banco. Null se esta versão do site não o conhece. */
export function packRefOf(value: unknown): PackRef | null {
  if (typeof value !== 'object' || value === null || !('kind' in value) || !('pack' in value)) return null
  const ref = { kind: value.kind, pack: value.pack } as PackRef
  return ORDER.includes(packKey(ref)) ? ref : null
}

export const packLabel = ({ kind, pack }: PackRef): GameText =>
  kind === 'ciclo' ? CYCLE_PACK.label : (PACKS_OF[kind].find(({ id }) => id === pack)?.label ?? { pt: 'Pacote', en: 'Pack' })
