import { drawOdds, EXTRA_CARDS, EXTRA_COUNT, partIncome, pilotIncome, RULES, weaponIncome } from '@/data/economy'
import { ANIMES } from '@/data/animes'
import { EDITION_IDS, EDITIONS, type EditionId } from '@/data/editions'
import { MAX_LEVEL } from '@/data/levels'
import { PILOTS } from '@/data/pilots'
import { SET_IDS } from '@/data/sets'
import { SLOT_IDS } from '@/data/slots'
import { WEAPON_IDS, WEAPONS } from '@/data/weapons'
import { createRng } from '@/game/rng'

/**
 * Simula quem joga 3 vezes por dia, gasta tudo na loja e funde os pares.
 * Cada compra é de um pacote geral: metade pilotos, o resto dividido entre peças e armas.
 * Serve para ver se a renda cresce num ritmo bom e tem teto. Conta a brilhante como se
 * a cópia dela fosse sempre a melhor, então a renda real fica um pouco abaixo. As especiais
 * saem assim que há o coringa e uma carta de peça ou piloto do nível dele.
 */
const CYCLES_PER_DAY = 6
const VISIT_EVERY = 2
const CHECK_DAYS = [1, 3, 7, 14, 30, 60]
/** Chance de cada compra ser de pilotos e de peças. O que sobra é de armas. */
const SHARE = { pilots: 0.5, parts: 0.25 }
const MAX_BUYS_PER_CYCLE = 60
const PARTS = SET_IDS.flatMap((set) => SLOT_IDS.map((slot) => `${set}:${slot}`))

const rng = createRng(2026)
const copies = new Map<string, number[]>()
const foils = new Set<string>()
let jokers = 0
/** Coringas de especial guardados e quantas especiais já saíram. */
const molds = new Map<EditionId, number>()
const editions = new Set<`${string}@${EditionId}`>()
const EXTRA_WEIGHT = EXTRA_CARDS.reduce((sum, { weight }) => sum + weight, 0)

function add(ref: string, level = 1): void {
  const levels = copies.get(ref) ?? copies.set(ref, Array.from({ length: MAX_LEVEL }, () => 0)).get(ref)
  if (!levels) return
  levels[level - 1] = (levels[level - 1] ?? 0) + 1
  if ((levels[level - 1] ?? 0) < 2 || level === MAX_LEVEL) return
  levels[level - 1] = (levels[level - 1] ?? 0) - 2
  add(ref, level + 1)
}
const levelOf = (ref: string) => (copies.get(ref) ?? []).reduce((best, count, index) => (count > 0 ? index + 1 : best), 0)

function draw<Id>(odds: ReadonlyMap<Id, number>): string {
  let left = rng.next()
  for (const [id, chance] of odds) {
    left -= chance
    if (left <= 0) return String(id)
  }
  return String([...odds.keys()][0])
}

const PILOT_ODDS = drawOdds(PILOTS)
const WEAPON_ODDS = drawOdds(WEAPON_IDS.map((id) => ({ id, rarity: WEAPONS[id].rarity })))
const pilotRef = () => draw(PILOT_ODDS)
const weaponRef = () => draw(WEAPON_ODDS)
const partRef = () => PARTS[Math.floor(rng.next() * PARTS.length)] ?? 'guardiao:cabeca'

/** Abre pilotos, peças e armas e sorteia as extras. */
function open(pilots: number, parts: number, weapons: number): void {
  for (let index = 0; index < pilots; index++) add(pilotRef())
  for (let index = 0; index < parts; index++) add(partRef())
  for (let index = 0; index < weapons; index++) add(weaponRef())
  let roll = rng.next() * 100
  const extras = EXTRA_COUNT.find(({ percent }) => (roll -= percent) <= 0)?.count ?? 0
  for (let index = 0; index < extras; index++) {
    let left = rng.next() * EXTRA_WEIGHT
    const extra = EXTRA_CARDS.find(({ weight }) => (left -= weight) <= 0)?.id ?? 'brilhante'
    if (extra === 'coringa') {
      jokers += 1
      continue
    }
    if (extra !== 'brilhante') {
      molds.set(extra, (molds.get(extra) ?? 0) + 1)
      continue
    }
    const ref = pilots > 0 ? pilotRef() : parts > 0 ? partRef() : weaponRef()
    foils.add(ref)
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

/** Gasta cada coringa de especial em uma carta do nível dele, piloto antes de peça e arma. */
function spendMolds(): void {
  for (const [edition, count] of molds) {
    const { level } = EDITIONS[edition]
    for (let left = count; left > 0; left--) {
      const ref = [...PILOTS.map(({ id }) => String(id)), ...PARTS, ...WEAPON_IDS].find((one) => (copies.get(one)?.[level - 1] ?? 0) > 0 && !editions.has(`${one}@${edition}`))
      const levels = ref && copies.get(ref)
      if (!ref || !levels) break
      levels[level - 1] = (levels[level - 1] ?? 0) - 1
      editions.add(`${ref}@${edition}`)
      molds.set(edition, (molds.get(edition) ?? 0) - 1)
    }
  }
}
const editionIncome = () =>
  [...editions].reduce((sum, key) => {
    const edition = EDITION_IDS.find((id) => key.endsWith(`@${id}`))
    return edition ? sum + (key.includes(':') || !/^\d/.test(key) ? EDITIONS[edition].partIncome : EDITIONS[edition].pilotIncome) : sum
  }, 0)

const bonus = (ref: string) => (foils.has(ref) ? RULES.specialIncome : 1)

function income(): number {
  const cards = [...PILOTS.map(({ id, rarity }) => (levelOf(String(id)) ? pilotIncome(rarity, levelOf(String(id))) * bonus(String(id)) : 0)), ...PARTS.map((ref) => (levelOf(ref) ? partIncome(levelOf(ref)) * bonus(ref) : 0)), ...WEAPON_IDS.map((id) => (levelOf(id) ? weaponIncome(WEAPONS[id].rarity, levelOf(id)) * bonus(id) : 0))]
  const sets = SET_IDS.map((set) => RULES.setBonus * Math.min(...SLOT_IDS.map((slot) => levelOf(`${set}:${slot}`))))
  const universes = ANIMES.map(({ id }) => RULES.universeBonus * Math.min(...PILOTS.filter(({ animeId }) => animeId === id).map((pilot) => levelOf(String(pilot.id)))))
  return [...cards, ...sets, ...universes].reduce((sum, coins) => sum + coins, editionIncome())
}

let coins: number = RULES.startCoins
for (const { id } of PILOTS.filter(({ rarity }) => rarity === 'comum').slice(0, 8)) add(String(id))
for (const ref of PARTS.slice(0, 5)) add(ref)
for (const ref of WEAPON_IDS.filter((id) => WEAPONS[id].rarity === 'comum').slice(0, 4)) add(ref)
for (let cycle = 1; cycle <= 60 * CYCLES_PER_DAY; cycle++) {
  coins += income()
  if (cycle % VISIT_EVERY === 0) coins += (RULES.paidFightsPerCycle * (RULES.winCoins + RULES.loseCoins)) / 2
  open(RULES.pilotsPerCycleBox, RULES.cardsPerPack - RULES.pilotsPerCycleBox - RULES.weaponsPerCycleBox, RULES.weaponsPerCycleBox)
  for (let buys = 0; buys < MAX_BUYS_PER_CYCLE && coins >= RULES.pilotPackPrice; buys++) {
    const choice = rng.next()
    if (choice < SHARE.pilots) {
      coins -= RULES.pilotPackPrice
      open(RULES.cardsPerPack, 0, 0)
    } else if (choice < SHARE.pilots + SHARE.parts) {
      coins -= RULES.partPackPrice
      open(0, RULES.cardsPerPack, 0)
    } else {
      coins -= RULES.weaponPackPrice
      open(0, 0, RULES.cardsPerPack)
    }
  }
  spendMolds()
  spendJokers()
  const day = cycle / CYCLES_PER_DAY
  if (CHECK_DAYS.includes(day)) console.log(`dia ${String(day).padStart(2)}: renda ${String(income()).padStart(5)} por ciclo, ${[...copies.keys()].length} de ${PILOTS.length + PARTS.length + WEAPON_IDS.length} cartas, ${editions.size} especiais`)
}
