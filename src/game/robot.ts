import { ENERGY } from '@/data/balance'
import { isLevel } from '@/data/levels'
import { PILOT_BY_ID, type Pilot } from '@/data/pilots'
import { isSetId } from '@/data/sets'
import { SLOT_IDS, type SlotId } from '@/data/slots'
import type { RobotParts } from './parts'

/** Robô montado: um piloto (id do AniList) e uma peça em cada encaixe. */
export interface RobotBuild {
  readonly name: string
  readonly pilots: Readonly<Record<SlotId, number>>
  /** Nível de cada piloto. */
  readonly levels: Readonly<Record<SlotId, number>>
  readonly parts: RobotParts
}

export type Crew = Readonly<Record<SlotId, Pilot>>

export type BuildIssue =
  | { readonly code: 'piloto-desconhecido'; readonly slot: SlotId }
  | { readonly code: 'piloto-repetido'; readonly slot: SlotId }
  | { readonly code: 'nivel-invalido'; readonly slot: SlotId }
  | { readonly code: 'peca-invalida'; readonly slot: SlotId }
  | { readonly code: 'energia-excedida'; readonly cost: number; readonly limit: number }

export interface EnergyUse {
  readonly cost: number
  readonly limit: number
  readonly fits: boolean
}

/** Soma dos custos sem o tronco, que não gasta energia e aumenta o limite. */
export function energyUse(crew: Crew): EnergyUse {
  let cost = 0
  for (const slot of SLOT_IDS) {
    if (slot !== 'tronco') cost += crew[slot].cost
  }
  const limit = ENERGY.base + ENERGY.torsoBonus[crew.tronco.rarity]
  return { cost, limit, fits: cost <= limit }
}

/** Tripulação do robô, ou null se algum piloto não existir. */
export function crewOf(build: RobotBuild): Crew | null {
  const crew: Partial<Record<SlotId, Pilot>> = {}
  for (const slot of SLOT_IDS) {
    const pilot = PILOT_BY_ID.get(build.pilots[slot])
    if (!pilot) return null
    crew[slot] = pilot
  }
  return crew as Crew
}

/** Tudo o que impede o robô de lutar. Lista vazia: pode lutar. */
export function checkBuild(build: RobotBuild): BuildIssue[] {
  const issues: BuildIssue[] = []
  const seen = new Set<number>()
  for (const slot of SLOT_IDS) {
    const id = build.pilots[slot]
    if (!PILOT_BY_ID.has(id)) issues.push({ code: 'piloto-desconhecido', slot })
    else if (seen.has(id)) issues.push({ code: 'piloto-repetido', slot })
    seen.add(id)
    const part = build.parts[slot]
    if (!isLevel(build.levels[slot])) issues.push({ code: 'nivel-invalido', slot })
    if (!isSetId(part.set) || !isLevel(part.level)) issues.push({ code: 'peca-invalida', slot })
  }
  const crew = crewOf(build)
  if (crew) {
    const { cost, limit, fits } = energyUse(crew)
    if (!fits) issues.push({ code: 'energia-excedida', cost, limit })
  }
  return issues
}

/** Tripulação de um robô válido. Lança erro se ele não puder lutar. */
export function requireCrew(build: RobotBuild): Crew {
  const issues = checkBuild(build)
  const crew = crewOf(build)
  if (issues.length > 0 || !crew) {
    throw new Error(`Robô inválido (${build.name}): ${issues.map((issue) => issue.code).join(', ')}`)
  }
  return crew
}
