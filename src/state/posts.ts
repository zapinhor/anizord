import type { Post } from '@/data/posts'
import type { Item, PostState } from '@/net/types'
import { knownOf } from './items'

/** Meta da barra: dobra a cada nível. Mesma conta de game.post_goal. */
export const goalAt = (goal: number, level: number) => goal * 2 ** (level - 1)

/** O poder da carta é o pedido no lugar? Lugar sem poder definido aceita qualquer um. */
export function suits(item: Item, post: Post, slot: number): boolean {
  const known = knownOf(item)
  const power = post.slots[slot - 1]
  return known?.kind === 'piloto' && (power === null || known.pilot.classId === power)
}

/** Pontos por ciclo da carta naquele lugar. O nível que passa do nível do posto não conta. Mesma conta de game.post_points. */
export function pointsOf(item: Item, post: Post, slot: number, level = item.level): number {
  return (2 ** Math.min(item.level, level) * (item.special || item.edition ? 2 : 1) * (suits(item, post, slot) ? 3 : 2)) / 2
}

/** Quem está em cada lugar, do 1 ao 4. */
export const crewOf = (post: Post, state: PostState, items: readonly Item[]): (Item | null)[] =>
  post.slots.map((_, index) => items.find(({ id }) => id === state.crew[index + 1]) ?? null)

/** O posto com aquela carta no lugar (ou sem ninguém): nível e pontos por ciclo. */
export function forecast(post: Post, crew: readonly (Item | null)[], slot: number, item: Item | null, before: number): { level: number; rate: number } {
  const next = crew.map((member, index) => (index === slot - 1 ? item : member))
  const levels = next.flatMap((member) => (member ? [member.level] : []))
  const level = levels.length > 0 ? Math.min(...levels) : before
  return { level, rate: next.reduce((sum, member, index) => sum + (member ? pointsOf(member, post, index + 1, level) : 0), 0) }
}

export const isFull = ({ points, goal }: Pick<PostState, 'points' | 'goal'>) => points >= goal

/** Segundos até a barra encher, contando que os pontos caem na virada de cada ciclo. Null se ninguém está rendendo. */
export function readyIn({ points, goal, rate }: Pick<PostState, 'points' | 'goal' | 'rate'>, now: number, nextCycleAt: number, cycleSeconds: number): number | null {
  if (points >= goal) return 0
  if (rate <= 0) return null
  return Math.max(0, nextCycleAt - now) + (Math.ceil((goal - points) / rate) - 1) * cycleSeconds
}

export const endOf = ({ endsAt }: Post): number | null => (endsAt ? Date.parse(endsAt) / 1000 : null)

/** Segundos de descanso que faltam. */
export const restLeft = ({ restUntil }: Pick<Item, 'restUntil'>, now: number) => (restUntil ? Math.max(0, restUntil - now) : 0)

/** 150 vira "1 certo e 50% de mais 1". */
export const prizeSplit = (percent: number) => ({ sure: Math.floor(percent / 100), chance: percent % 100 })
