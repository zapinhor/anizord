import { drawOdds, EXTRA_COUNT, partIncome, pilotIncome, RULES } from '@/data/economy'
import { ANIMES } from '@/data/animes'
import { MAX_LEVEL } from '@/data/levels'
import { PILOTS, type Pilot } from '@/data/pilots'
import { SET_IDS } from '@/data/sets'
import { SLOT_IDS } from '@/data/slots'
import { createRng } from '@/game/rng'

/**
 * Simula quem joga 3 vezes por dia, gasta tudo na loja e funde os pares.
 * Serve para ver se a renda cresce num ritmo bom e tem teto. Conta a especial como se
 * a cópia dela fosse sempre a melhor, então a renda real fica um pouco abaixo.
 */
const CYCLES_PER_DAY = 6
const VISIT_EVERY = 2
const CHECK_DAYS = [1, 3, 7, 14, 30, 60]
const PILOT_SHARE = 0.6
const MAX_BUYS_PER_CYCLE = 60
const PARTS = SET_IDS.flatMap((set) => SLOT_IDS.map((slot) => `${set}:${slot}`))

const rng = createRng(2026)
const copies = new Map<string, number[]>()
const specials = new Set<string>()
let jokers = 0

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

const pilotRef = () => String(drawPilot(PILOTS)?.id)
const partRef = () => PARTS[Math.floor(rng.next() * PARTS.length)] ?? 'guardiao:cabeca'

/** Abre pilotos e peças e sorteia as extras. */
function open(pilots: number, parts: number): void {
  for (let index = 0; index < pilots; index++) add(pilotRef())
  for (let index = 0; index < parts; index++) add(partRef())
  let roll = rng.next() * 100
  const extras = EXTRA_COUNT.find(({ percent }) => (roll -= percent) <= 0)?.count ?? 0
  for (let index = 0; index < extras; index++) {
    if (rng.next() * 100 < RULES.jokerPercent) {
      jokers += 1
      continue
    }
    const ref = pilots > 0 ? pilotRef() : partRef()
    specials.add(ref)
    add(ref)
  }
}

/** Gasta os coringas na carta que mais sobe a renda por coringa. */
function spendJokers(): void {
  for (;;) {
    const options = PILOTS.flatMap(({ id, rarity }) => {
      const level = levelOf(String(id))
      return level > 0 && level < MAX_LEVEL && level <= jokers ? [{ ref: String(id), level, gain: (pilotIncome(rarity, level + 1) - pilotIncome(rarity, level)) / level }] : []
    }).sort((a, b) => b.gain - a.gain)
    const best = options[0]
    const levels = best && copies.get(best.ref)
    if (!best || !levels) return
    jokers -= best.level
    levels[best.level - 1] = (levels[best.level - 1] ?? 0) - 1
    add(best.ref, best.level + 1)
  }
}

const bonus = (ref: string) => (specials.has(ref) ? RULES.specialIncome : 1)

function income(): number {
  const cards = [...PILOTS.map(({ id, rarity }) => (levelOf(String(id)) ? pilotIncome(rarity, levelOf(String(id))) * bonus(String(id)) : 0)), ...PARTS.map((ref) => (levelOf(ref) ? partIncome(levelOf(ref)) * bonus(ref) : 0))]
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
  open(RULES.pilotsPerCycleBox, RULES.cardsPerPack - RULES.pilotsPerCycleBox)
  for (let buys = 0; buys < MAX_BUYS_PER_CYCLE && coins >= RULES.pilotPackPrice; buys++) {
    if (rng.next() < PILOT_SHARE) {
      coins -= RULES.pilotPackPrice
      open(RULES.cardsPerPack, 0)
    } else {
      coins -= RULES.partPackPrice
      open(0, RULES.cardsPerPack)
    }
  }
  spendJokers()
  const day = cycle / CYCLES_PER_DAY
  if (CHECK_DAYS.includes(day)) console.log(`dia ${String(day).padStart(2)}: renda ${String(income()).padStart(5)} por ciclo, ${[...copies.keys()].length} de ${PILOTS.length + PARTS.length} cartas`)
}
