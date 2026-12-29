import { BATTLE } from '@/data/balance'
import { SLOT_IDS, type SlotId } from '@/data/slots'
import type { BattleEvent, EndReason, EventOf, Side, Source } from './events'

export interface SideSummary {
  readonly damage: Readonly<Record<Source, number>>
  readonly totalDamage: number
  readonly healed: number
  /** Peça que mais causou dano, sem contar a fusão. */
  readonly highlight: { readonly slot: SlotId; readonly pilotId: number; readonly share: number } | null
}

export interface BattleSummary {
  readonly winner: Side
  readonly reason: EndReason
  readonly seconds: number
  readonly sides: Readonly<Record<Side, SideSummary>>
}

export function eventsOf<T extends BattleEvent['type']>(events: readonly BattleEvent[], type: T): EventOf<T>[] {
  return events.filter((event): event is EventOf<T> => event.type === type)
}

function summarizeSide(events: readonly BattleEvent[], side: Side, pilots: Readonly<Record<SlotId, number>>): SideSummary {
  const damage: Record<Source, number> = {
    cabeca: 0,
    tronco: 0,
    bracoDireito: 0,
    bracoEsquerdo: 0,
    pernas: 0,
    fusao: 0,
  }
  let totalDamage = 0
  let healed = 0
  for (const event of events) {
    // Em curse, `side` é quem sofre: o dano pertence ao outro lado.
    const isMine = (event.type === 'hit' && event.side === side) || (event.type === 'curse' && event.side !== side)
    if (isMine) {
      damage[event.source] += event.damage
      totalDamage += event.damage
    } else if (event.type === 'heal' && event.side === side) {
      healed += event.amount
    }
  }
  const slot = SLOT_IDS.reduce((best, candidate) => (damage[candidate] > damage[best] ? candidate : best))
  const highlight = damage[slot] > 0 ? { slot, pilotId: pilots[slot], share: damage[slot] / totalDamage } : null
  return { damage, totalDamage, healed, highlight }
}

/** Resumo para a tela de resultado, calculado só a partir dos eventos. */
export function summarizeBattle(events: readonly BattleEvent[]): BattleSummary {
  const start = events[0]
  const end = events.at(-1)
  if (start?.type !== 'start' || end?.type !== 'end') throw new Error('Lista de eventos incompleta')
  return {
    winner: end.winner,
    reason: end.reason,
    seconds: end.tick / BATTLE.ticksPerSecond,
    sides: {
      a: summarizeSide(events, 'a', start.robots.a.pilots),
      b: summarizeSide(events, 'b', start.robots.b.pilots),
    },
  }
}
