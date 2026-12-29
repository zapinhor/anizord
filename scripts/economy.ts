import { drawOdds, partIncome, pilotIncome, RULES, UNIVERSE_COUNT } from '@/data/economy'
import { ANIMES } from '@/data/animes'
import { MAX_LEVEL } from '@/data/levels'
import { PILOTS, type Pilot } from '@/data/pilots'
import { SET_IDS } from '@/data/sets'
import { SLOT_IDS } from '@/data/slots'
import { createRng } from '@/game/rng'

/**
 * Simula quem joga 3 vezes por dia, gasta tudo na loja e funde os pares.
 * Serve para ver se a renda cresce num ritmo bom e tem teto.
 */
const CYCLES_PER_DAY = 6
const VISIT_EVERY = 2
const CHECK_DAYS = [1, 3, 7, 14, 30, 60]
const UNIVERSE_SHARE = 0.6
const MAX_BUYS_PER_CYCLE = 60
const PARTS = SET_IDS.flatMap((set) => SLOT_IDS.map((slot) => `${set}:${slot}`))

const rng = createRng(2026)
const copies = new Map<string, number[]>()

function add(ref: string, level = 1): void {
  const levels = copies.get(ref) ?? copies.set(ref, Array.from({ length: MAX_LEVEL }, () => 0)).get(ref)
  if (!levels) return
  levels[level - 1] = (levels[level - 1] ?? 0) + 1
  if ((levels[level - 1] ?? 0) < 2 || level === MAX_LEVEL) return
  levels[level - 1] = (levels[level - 1] ?? 0) - 2
  add(ref, level + 1)
}
const levelOf = (ref: string) => (copies.get(ref) ?? []).reduce((best, count, index) => (count > 0 ? index + 1 : best), 0)

function drawPilot(from: readonly Pilot[]): Pilot | undefined {
  let left = rng.next()
  for (const [id, chance] of drawOdds(from)) {
    left -= chance
    if (left <= 0) return from.find((pilot) => pilot.id === id)
  }
  return from[0]
}

function openUniverse(): void {
  const anime = ANIMES[Math.floor(rng.next() * ANIMES.length)]
  let roll = rng.next() * 100
  const count = UNIVERSE_COUNT.find(({ percent }) => (roll -= percent) <= 0)?.count ?? 2
  let left = PILOTS.filter(({ animeId }) => animeId === anime?.id)
  for (let index = 0; index < count; index++) {
    const pilot = drawPilot(left)
    if (!pilot) return
    left = left.filter(({ id }) => id !== pilot.id)
    add(String(pilot.id))
  }
}
const openPart = () => add(PARTS[Math.floor(rng.next() * PARTS.length)] ?? 'guardiao:cabeca')

function income(): number {
  const cards = [...PILOTS.map(({ id, rarity }) => (levelOf(String(id)) ? pilotIncome(rarity, levelOf(String(id))) : 0)), ...PARTS.map((ref) => (levelOf(ref) ? partIncome(levelOf(ref)) : 0))]
  const sets = SET_IDS.map((set) => RULES.setBonus * Math.min(...SLOT_IDS.map((slot) => levelOf(`${set}:${slot}`))))
  const universes = ANIMES.map(({ id }) => RULES.universeBonus * Math.min(...PILOTS.filter(({ animeId }) => animeId === id).map((pilot) => levelOf(String(pilot.id)))))
  return [...cards, ...sets, ...universes].reduce((sum, coins) => sum + coins, 0)
}

let coins: number = RULES.startCoins
for (const { id } of PILOTS.filter(({ rarity }) => rarity === 'comum').slice(0, 8)) add(String(id))
for (const ref of PARTS.slice(0, 5)) add(ref)
for (let cycle = 1; cycle <= 60 * CYCLES_PER_DAY; cycle++) {
  coins += income()
  if (cycle % VISIT_EVERY === 0) coins += (RULES.paidFightsPerCycle * (RULES.winCoins + RULES.loseCoins)) / 2
  const pilot = drawPilot(PILOTS)
  if (pilot) add(String(pilot.id))
  openPart()
  for (let buys = 0; buys < MAX_BUYS_PER_CYCLE && coins >= RULES.universePrice; buys++) {
    if (rng.next() < UNIVERSE_SHARE) {
      coins -= RULES.universePrice
      openUniverse()
    } else {
      coins -= RULES.mixedBoxPrice
      for (let index = 0; index < RULES.partsPerBox; index++) openPart()
    }
  }
  const day = cycle / CYCLES_PER_DAY
  if (CHECK_DAYS.includes(day)) console.log(`dia ${String(day).padStart(2)}: renda ${String(income()).padStart(5)} por ciclo, ${[...copies.keys()].length} de ${PILOTS.length + PARTS.length} cartas`)
}
