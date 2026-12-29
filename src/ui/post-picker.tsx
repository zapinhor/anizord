'use client'

import { useMemo, useState } from 'react'
import { CLASSES } from '@/data/classes'
import { ROMAN } from '@/data/levels'
import type { Post } from '@/data/posts'
import { POST } from '@/i18n/places'
import { useLang } from '@/i18n/use-lang'
import type { GameState, Item, PostState } from '@/net/types'
import { filterItems, NO_FILTERS, sortStacks, type CardFilters } from '@/state/filters'
import { isFree, stacksOf, type Stack } from '@/state/items'
import { forecast, pointsOf, restLeft, suits } from '@/state/posts'
import { Dialog } from './bits'
import { CardFilterBar } from './card-filters'
import { ItemCard } from './item-card'
import { duration, useServerNow } from './time'

interface PostPickerProps {
  readonly game: GameState
  readonly post: Post
  readonly state: PostState
  readonly crew: readonly (Item | null)[]
  /** Lugar, de 1 a 4. */
  readonly slot: number
  readonly busy: boolean
  readonly onPick: (item: Item) => void
  readonly onClose: () => void
}

/** Escolha de quem vai para um lugar: quanto cada carta junta ali e o que ela faz com o nível do posto. */
export function PostPicker({ game, post, state, crew, slot, busy, onPick, onClose }: PostPickerProps) {
  const { t } = useLang()
  const now = useServerNow()
  const [filters, setFilters] = useState<CardFilters>(NO_FILTERS)
  const power = post.slots[slot - 1]
  const { items, wishes } = game

  const stacks = useMemo(() => {
    const free = items.filter((item) => item.kind === 'piloto' && isFree(item) && !crew.some((member, index) => member?.ref === item.ref && index !== slot - 1))
    const sorted = sortStacks(stacksOf(filterItems(free, filters, wishes, t)), filters, items, t)
    // Na ordem de sempre, quem rende mais neste lugar vem na frente.
    return filters.sort === 'nivel' ? sorted.sort((a, b) => (filters.down ? 1 : -1) * (pointsOf(b.top, post, slot) - pointsOf(a.top, post, slot))) : sorted
  }, [crew, filters, items, post, slot, t, wishes])

  // Quem descansa fica à parte, no fim: não dá para escolher.
  const awake: Stack[] = []
  const resting: Stack[] = []
  for (const stack of stacks) {
    const able = stack.items.filter((item) => restLeft(item, now) <= 0)
    if (able[0]) awake.push({ ...stack, items: able, top: able[0] })
    const tired = stack.items.filter((item) => restLeft(item, now) > 0)
    if (tired[0]) resting.push({ ...stack, key: `${stack.key}:descansa`, items: tired, top: tired[0] })
  }

  return (
    <Dialog title={`${t(post.name)}: ${power ? t(CLASSES[power].label) : t(POST.anyPower)}`} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <p className="text-soft">{t(POST.pickNote)}</p>
        <CardFilterBar kind="piloto" filters={filters} onChange={setFilters} without={['used', 'locked']} />
        {awake.length + resting.length === 0 ? (
          <p className="py-4 text-soft">{t(POST.none)}</p>
        ) : (
          <ul className="grid grid-cols-2 gap-x-5 gap-y-6 p-2 min-[420px]:grid-cols-3 sm:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))]">
            {awake.map(({ key, items: same, top }) => {
              const { level } = forecast(post, crew, slot, top, state.level)
              const [gain, alone] = [pointsOf(top, post, slot, level), pointsOf(top, post, slot)]
              // Posto vazio ainda não tem nível para subir ou descer.
              const moved = crew.some(Boolean) && level !== state.level
              return (
                <li key={key} className="flex flex-col gap-2 text-center leading-tight">
                  <ItemCard item={top} count={same.length} note={suits(top, post, slot) && power ? t(POST.best) : undefined} disabled={busy} onClick={() => onPick(top)} />
                  <span className="text-lg font-bold text-[#FF93D2] tabular-nums">
                    {alone > gain && <s className="mr-1.5 text-soft">+{alone}</s>}+{gain}
                  </span>
                  {moved && <span className={`text-sm font-semibold ${level < state.level ? 'text-alert' : 'text-energy'}`}>{t(level < state.level ? POST.lowers : POST.raises, { level: ROMAN[level - 1] ?? level })}</span>}
                </li>
              )
            })}
            {resting.map(({ key, items: same, top }) => (
              <li key={key} className="flex flex-col gap-2 text-center leading-tight">
                <ItemCard item={top} count={same.length} disabled onClick={() => undefined} />
                <span className="text-sm font-semibold text-soft tabular-nums">{t(POST.resting, { time: duration(Math.min(...same.map((item) => restLeft(item, now)))) })}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  )
}
