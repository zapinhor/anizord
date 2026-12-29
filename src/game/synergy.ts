import { SYNC } from '@/data/balance'
import { RIVALRIES } from '@/data/rivals'
import { SLOT_IDS, type SlotId } from '@/data/slots'
import type { GameText } from '@/data/text'
import type { Crew } from './robot'

export interface AnimeSync {
  readonly animeId: number
  readonly pilots: number
  readonly bonus: number
}

/**
 * Sincronia do maior grupo do mesmo anime. Grupos não se somam, senão duas
 * duplas (16%) valeriam mais do que um trio (15%).
 */
export function animeSync(crew: Crew): AnimeSync | null {
  const counts = new Map<number, number>()
  for (const slot of SLOT_IDS) {
    const { animeId } = crew[slot]
    counts.set(animeId, (counts.get(animeId) ?? 0) + 1)
  }
  let best: AnimeSync | null = null
  for (const [animeId, pilots] of counts) {
    const tier = SYNC.tiers.find((option) => pilots >= option.pilots)
    if (tier && (!best || pilots > best.pilots)) best = { animeId, pilots, bonus: tier.bonus }
  }
  return best
}

export function hasTotalChaos(crew: Crew): boolean {
  return new Set(SLOT_IDS.map((slot) => crew[slot].classId)).size === SLOT_IDS.length
}

export interface ActiveRivalry {
  readonly slots: readonly [SlotId, SlotId]
  readonly lines: readonly GameText[]
}

export function activeRivalries(crew: Crew): ActiveRivalry[] {
  const slotOf = (pilotId: number) => SLOT_IDS.find((slot) => crew[slot].id === pilotId)
  return RIVALRIES.flatMap(({ pair, lines }) => {
    const first = slotOf(pair[0])
    const second = slotOf(pair[1])
    return first && second ? [{ slots: [first, second] as const, lines }] : []
  })
}
