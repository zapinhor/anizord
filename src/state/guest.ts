import { BATTLE_VERSION } from '@/data/balance'
import { drawOdds, RULES } from '@/data/economy'
import { isLevel } from '@/data/levels'
import { OPPONENTS } from '@/data/opponents'
import { PILOT_BY_ID, PILOTS } from '@/data/pilots'
import { parsePartRef, SET_IDS } from '@/data/sets'
import { SLOT_IDS, type SlotId } from '@/data/slots'
import { isStarter, isWeaponId, MOUNT_OF, WEAPON_SLOTS, weaponsOf } from '@/data/weapons'
import { autoName } from '@/game/naming'
import { opponentBuild } from '@/game/opponent-build'
import { randomBuild } from '@/game/random-build'
import { createRng } from '@/game/rng'
import { requireCrew } from '@/game/robot'
import { toSnapshot, type RobotSnapshot } from '@/game/snapshot'
import { GameError } from '@/net/request'
import type { CardKind, FightReward, FightStart, GameState, Item, SlotItems } from '@/net/types'
import { snapshotOf } from './robot-items'

const KEY = 'anizord:convidado'
const VERSION = 1

interface Save {
  readonly version: typeof VERSION
  readonly items: readonly Item[]
  readonly name: string
  readonly slots: SlotItems
  readonly campaign: readonly number[]
  readonly wins: number
  readonly losses: number
  readonly pilotWins: number
}

let memory: Save | null = null
let openFight: FightStart | null = null

const random = (limit: number) => {
  const value = new Uint32Array(1)
  crypto.getRandomValues(value)
  return (value[0] ?? 0) % limit
}

function shuffled<T>(list: readonly T[]): T[] {
  const copy = [...list]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = random(index + 1)
    const [a, b] = [copy[index] as T, copy[other] as T]
    copy[index] = b
    copy[other] = a
  }
  return copy
}

const newItem = (kind: CardKind, ref: string): Item => ({
  id: `local-${random(2 ** 31)}-${random(2 ** 31)}`,
  kind,
  ref,
  level: 1,
  bound: true,
  locked: false,
  busy: null,
})

/** Uma arma comum em cada encaixe. Serve ao jogo novo e a quem jogava antes das armas. */
function armed(save: Save): Save {
  if (save.items.some(({ kind }) => kind === 'arma')) return save
  const slots = { ...save.slots }
  const weapons: Item[] = []
  for (const slot of WEAPON_SLOTS) {
    const [ref] = shuffled(weaponsOf(MOUNT_OF[slot]).filter((id) => isStarter(id) && !weapons.some((item) => item.ref === id)))
    if (!ref) continue
    const item = newItem('arma', ref)
    weapons.push(item)
    slots[slot] = { ...slots[slot], weapon: item.id }
  }
  return { ...save, items: [...save.items, ...weapons], slots }
}

/** Mesmo começo de quem tem conta: 6 comuns, 2 raros, uma peça de cada encaixe e quatro armas. */
function newSave(): Save {
  const pick = (rarity: string, count: number) =>
    shuffled(PILOTS.filter((pilot) => pilot.rarity === rarity)).slice(0, count).map(({ id }) => newItem('piloto', String(id)))
  const pilots = shuffled([...pick('comum', 6), ...pick('raro', 2)])
  const slots = {} as Record<SlotId, { pilot: string; part: string }>
  const parts = SLOT_IDS.map((slot, index) => {
    const part = newItem('peca', `${SET_IDS[random(SET_IDS.length)] ?? 'guardiao'}:${slot}`)
    slots[slot] = { pilot: pilots[index]?.id ?? '', part: part.id }
    return part
  })
  return armed({ version: VERSION, items: [...pilots, ...parts], name: 'Mecha Visitante', slots, campaign: [], wins: 0, losses: 0, pilotWins: 0 })
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0

function isItem(value: unknown): value is Item {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.ref !== 'string' || !isLevel(value.level)) return false
  if (value.kind === 'piloto') return PILOT_BY_ID.has(Number(value.ref))
  if (value.kind === 'arma') return isWeaponId(value.ref)
  return value.kind === 'peca' && parsePartRef(value.ref) !== null
}

/** Lê o jogo guardado. Qualquer coisa estranha devolve null, e o jogo recomeça. */
export function parseSave(text: string | null): Save | null {
  if (!text) return null
  try {
    const save: unknown = JSON.parse(text)
    if (!isRecord(save) || save.version !== VERSION || typeof save.name !== 'string' || !isRecord(save.slots)) return null
    if (!Array.isArray(save.items) || !save.items.every(isItem) || !Array.isArray(save.campaign) || !save.campaign.every(isCount)) return null
    if (!isCount(save.wins) || !isCount(save.losses) || !isCount(save.pilotWins)) return null
    const complete = save as unknown as Save
    return snapshotOf(complete.items, complete) ? complete : null
  } catch {
    return null
  }
}

function read(): Save {
  if (memory) return memory
  let saved: string | null = null
  try {
    saved = window.localStorage.getItem(KEY)
  } catch {
    // Sem armazenamento, o jogo do convidado vale até fechar a página.
  }
  const save = parseSave(saved)
  if (save) memory = armed(save)
  else write(newSave())
  return memory as Save
}

function write(save: Save): void {
  memory = save
  try {
    window.localStorage.setItem(KEY, JSON.stringify(save))
  } catch {
    // Mesmo caso: segue só na memória.
  }
}

export function guestState(): GameState {
  const save = read()
  const used = new Set(SLOT_IDS.flatMap((slot) => [save.slots[slot].pilot, save.slots[slot].part, save.slots[slot].weapon]))
  return {
    now: 0,
    nextCycleAt: 0,
    player: {
      name: '',
      coins: 0,
      pending: 0,
      income: 0,
      trophies: 0,
      wins: save.wins,
      losses: save.losses,
      pilotWins: save.pilotWins,
      paidFightsLeft: 0,
      boxes: 0,
      pity: 0,
      streak: 0,
      bestStreak: 0,
      crowns: 0,
    },
    items: save.items.map((item) => ({ ...item, locked: false, busy: used.has(item.id) ? 'robo' : null })),
    robot: { name: save.name, slots: save.slots },
    campaign: save.campaign,
    offersWaiting: 0,
    notices: 0,
    social: 0,
    posts: [],
    committee: 0,
    defense: { count: 0, coins: 0 },
    cupRunsLeft: 0,
    guessesLeft: 0,
    prestige: { level: 0, points: 0, perks: {} },
    kits: {},
    kitsLeft: 0,
    packs: [],
    wishes: [],
    gigs: [],
  }
}

export function guestSaveRobot(name: string, slots: SlotItems): RobotSnapshot {
  const save = read()
  const snapshot = snapshotOf(save.items, { name, slots })
  if (!snapshot) throw new GameError('robo-incompleto')
  write({ ...save, name, slots })
  return snapshot
}

export function guestStartFight(stage: number | null): FightStart {
  const save = read()
  const mine = snapshotOf(save.items, save)
  if (!mine) throw new GameError('robo-incompleto')
  const seed = random(2 ** 31)
  let theirs: RobotSnapshot
  if (stage === null) {
    const build = randomBuild(createRng(seed))
    theirs = { ...toSnapshot(build), name: autoName(requireCrew(build)) }
  } else {
    const opponent = OPPONENTS.find((option) => option.stage === stage)
    if (!opponent || (stage > 1 && !save.campaign.includes(stage - 1))) throw new GameError('fase-bloqueada')
    theirs = toSnapshot(opponentBuild(opponent))
  }
  openFight = { id: `local-${seed}`, seed, stage, version: BATTLE_VERSION, mine, theirs, npc: stage, opponent: theirs.name, opponentTrophies: null }
  return openFight
}

function drawPilot(): Item {
  const odds = drawOdds(PILOTS)
  let roll = random(1_000_000) / 1_000_000
  const drawn = PILOTS.find((pilot) => (roll -= odds.get(pilot.id) ?? 0) < 0) ?? PILOTS[0]
  return newItem('piloto', String(drawn?.id))
}

export function guestFinishFight(id: string, won: boolean): FightReward {
  if (openFight?.id !== id) throw new GameError('luta-encerrada')
  const { stage } = openFight
  openFight = null
  const save = read()
  const reached = won && save.pilotWins + 1 >= RULES.winsPerPilot
  const prize = reached ? [drawPilot()] : []
  write({
    ...save,
    items: [...prize, ...save.items],
    campaign: won && stage !== null && !save.campaign.includes(stage) ? [...save.campaign, stage].sort((a, b) => a - b) : save.campaign,
    wins: save.wins + (won ? 1 : 0),
    losses: save.losses + (won ? 0 : 1),
    pilotWins: reached ? 0 : save.pilotWins + (won ? 1 : 0),
  })
  return { coins: 0, trophies: 0, items: prize }
}
