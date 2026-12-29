import type { SlotId } from '@/data/slots'
import type { GameText } from '@/data/text'
import type { RobotParts } from '../parts'

export type Side = 'a' | 'b'
export type Source = SlotId | 'fusao'
export type Status = 'protegido' | 'acelerado' | 'enfraquecido' | 'atordoado'
export type EvadeReason = 'errou' | 'esquivou' | 'longe'
export type EndReason = 'nocaute' | 'arena' | 'tempo'

export interface StartingRobot {
  readonly name: string
  readonly pilots: Readonly<Record<SlotId, number>>
  readonly parts: RobotParts
  readonly maxHp: number
  readonly x: number
}

/**
 * Tudo o que acontece na luta, em ordem. `tick` conta passos de 1/30 s.
 * `side` é sempre quem age, menos em curse, arena, heal, status e charge,
 * em que é quem sofre ou recebe o efeito. `hp` é a vida depois do evento.
 */
export type BattleEvent = { readonly tick: number } & (
  | { readonly type: 'start'; readonly seed: number; readonly halfWidth: number; readonly robots: Readonly<Record<Side, StartingRobot>> }
  /** A partir deste passo o robô parte de `x` e anda `v` metros por segundo até o próximo move. */
  | { readonly type: 'move'; readonly side: Side; readonly x: number; readonly v: number }
  | { readonly type: 'windup'; readonly side: Side; readonly source: Source; readonly label: GameText; readonly hitTick: number }
  | { readonly type: 'hit'; readonly side: Side; readonly source: Source; readonly damage: number; readonly blocked: boolean; readonly hp: number }
  | { readonly type: 'evade'; readonly side: Side; readonly source: Source; readonly reason: EvadeReason }
  | { readonly type: 'curse'; readonly side: Side; readonly source: Source; readonly damage: number; readonly hp: number }
  | { readonly type: 'heal'; readonly side: Side; readonly source: Source; readonly amount: number; readonly hp: number }
  | { readonly type: 'status'; readonly side: Side; readonly status: Status; readonly untilTick: number }
  | { readonly type: 'chaos'; readonly side: Side; readonly source: Source; readonly label: GameText }
  | { readonly type: 'glitch'; readonly side: Side; readonly slot: SlotId; readonly line: GameText; readonly untilTick: number }
  | { readonly type: 'charge'; readonly side: Side; readonly value: number }
  | { readonly type: 'shrink'; readonly toHalfWidth: number; readonly untilTick: number }
  | { readonly type: 'arena'; readonly side: Side; readonly damage: number; readonly hp: number }
  | { readonly type: 'end'; readonly winner: Side; readonly reason: EndReason; readonly hp: Readonly<Record<Side, number>>; readonly x: Readonly<Record<Side, number>> }
)

export type EventOf<T extends BattleEvent['type']> = Extract<BattleEvent, { type: T }>
