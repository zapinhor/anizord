import { ANIMES } from './animes'
import { classOf, type ClassId } from './classes'
import { comparePilots, type PilotRecord } from './pilot-record'
import rawPilots from './pilots.json'
import { RARITIES, rarityForRank, type RarityId } from './rarities'

export interface Pilot extends PilotRecord {
  /** Posição entre os favoritos do próprio universo. */
  readonly rank: number
  readonly rarity: RarityId
  readonly cost: number
  readonly classId: ClassId
  /** Nome curto do anime, para a interface. */
  readonly animeLabel: string
}

/** Completa os registros com ranking, raridade, custo e classe. */
export function buildPilots(records: readonly PilotRecord[]): Pilot[] {
  const placed = new Map<number, number>()
  return [...records].sort(comparePilots).map((record) => {
    const rank = (placed.get(record.animeId) ?? 0) + 1
    placed.set(record.animeId, rank)
    const rarity = rarityForRank(rank)
    return {
      ...record,
      rank,
      rarity,
      cost: RARITIES[rarity].cost,
      classId: classOf(record.id),
      animeLabel: ANIMES.find((anime) => anime.id === record.animeId)?.label ?? record.animeName,
    }
  })
}

export const PILOTS: readonly Pilot[] = buildPilots(rawPilots)

export const PILOT_BY_ID: ReadonlyMap<number, Pilot> = new Map(
  PILOTS.map((pilot) => [pilot.id, pilot]),
)
