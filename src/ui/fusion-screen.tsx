'use client'

import { useMemo, useState } from 'react'
import { EDITION_IDS, EDITIONS } from '@/data/editions'
import { MAX_LEVEL, ROMAN } from '@/data/levels'
import { FUSION } from '@/i18n/collection'
import { EDITION } from '@/i18n/editions'
import { FILTERS } from '@/i18n/filters'
import { PACKS } from '@/i18n/packs'
import { NAV, UI } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { GameState, Item } from '@/net/types'
import { filterItems, NO_FILTERS, sortStacks, type CardFilters } from '@/state/filters'
import { canFuse, copiesOf, fits, foilChance, place, planOf, recipeOf } from '@/state/fusion'
import { knownOf, stacksOf } from '@/state/items'
import { act } from '@/state/session'
import { Dialog, ErrorNote } from './bits'
import { Button } from './button'
import { CardFilterBar } from './card-filters'
import { FuseAllDialog } from './fuse-all-dialog'
import { FusionTable } from './fusion-table'
import { ItemCard } from './item-card'
import { openingOf, type Opening } from './opening'
import { OpeningScene } from './opening-scene'
import { Screen } from './screen'
import { useAction } from './use-action'

const PAGE = 60
/** Quantas cartas a cena mostra depois de fundir todas. */
const SCENE_SIZE = 7
const JOKERS = [null, ...EDITION_IDS] as const

interface Result {
  readonly title: string
  readonly note?: string
  readonly used: readonly Item[]
  readonly opening: Opening
}

/** Os cinco coringas, inclusive os que faltam, com o nível de carta que cada um aceita. Com algo na mesa, só os que ainda servem. */
function JokerRow({ jokers, chosen, busy, onPick }: { jokers: readonly Item[]; chosen: readonly Item[]; busy: boolean; onPick: (item: Item) => void }) {
  const { t } = useLang()
  const rest = jokers.filter(({ id }) => chosen.every((used) => used.id !== id))
  const shown = chosen.length === 0 ? JOKERS : JOKERS.filter((edition) => rest.some((item) => item.ref === (edition ?? 'coringa') && fits(chosen, item)))
  if (shown.length === 0) return null
  return (
    <section className="flex flex-col gap-1">
      <h2 className="font-display text-2xl">{t(FUSION.jokers)}</h2>
      <ul className="flex gap-4 overflow-x-auto p-2">
        {shown.map((edition) => {
          const ref = edition ?? 'coringa'
          const mine = rest.filter((item) => item.ref === ref)
          const next = mine[0]
          return (
            <li key={ref} className="flex w-24 shrink-0 flex-col gap-2 text-center text-sm leading-tight font-semibold sm:w-28">
              <ItemCard item={next ?? { kind: 'coringa', ref, level: 1 }} count={mine.length} disabled={busy || !next} onClick={() => next && onPick(next)} />
              <span>{edition ? t(EDITION.fits, { level: ROMAN[EDITIONS[edition].level - 1] ?? '' }) : t(PACKS.jokerShort)}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Fusion({ game }: { game: GameState }) {
  const { t } = useLang()
  const { run, busy, error } = useAction()
  const { items, wishes } = game
  const [filters, setFilters] = useState<CardFilters>(NO_FILTERS)
  const [limit, setLimit] = useState(PAGE)
  const [picked, setPicked] = useState<readonly string[]>([])
  const [asking, setAsking] = useState(false)
  const [rolling, setRolling] = useState(false)
  const [result, setResult] = useState<Result | null>(null)

  const free = useMemo(() => items.filter(canFuse), [items])
  const jokers = free.filter(({ kind }) => kind === 'coringa')
  const plans = useMemo(() => planOf(items), [items])
  const total = plans.reduce((sum, { fusions }) => sum + fusions, 0)
  const chosen = picked.flatMap((id) => free.find((item) => item.id === id) ?? [])

  const copies = useMemo(() => {
    // Carta no nível máximo só entra na mesa quando há coringa de especial para ela.
    const top = free.some((item) => {
      const known = knownOf(item)
      return known?.kind === 'coringa' && known.edition !== null && EDITIONS[known.edition].level === MAX_LEVEL
    })
    const usable = free.filter(({ kind, level }) => kind !== 'coringa' && (level < MAX_LEVEL || top))
    const groups = sortStacks(copiesOf(filterItems(usable, filters, wishes, t)), filters, items, t)
    // As repetidas ficam sempre na frente, em qualquer ordem escolhida.
    return [...groups.filter(({ items: same }) => same.length > 1), ...groups.filter(({ items: same }) => same.length === 1)].flatMap(({ items: same }) => same.map((item) => ({ item, count: same.length })))
  }, [free, filters, wishes, items, t])

  // Com algo na mesa, a lista mostra só o que ainda funde com ele: primeiro as cópias da mesma carta.
  const base = chosen.find(({ kind }) => kind !== 'coringa')
  const open = chosen.length === 0 ? copies : copies.filter(({ item }) => !picked.includes(item.id) && fits(chosen, item))
  const listed = base ? [...open.filter(({ item }) => item.ref === base.ref), ...open.filter(({ item }) => item.ref !== base.ref)] : open
  const ready = recipeOf(chosen) !== null

  const chance = foilChance(chosen)
  const fuse = () => {
    setRolling(false)
    void run(async () => {
      const made = await act(() => rpc('fuse', { p_items: chosen.map(({ id }) => id) }))
      setPicked([])
      setResult({ title: t(FUSION.result), used: chosen, opening: openingOf(made.items, items) })
    })
  }
  const fuseAll = (skip: readonly string[], mix: boolean) => {
    setAsking(false)
    void run(async () => {
      const pair = planOf(items, mix).find(({ key }) => !skip.includes(key))?.used.slice(0, 2) ?? []
      const made = await act(() => rpc('fuse_all', { p_skip: skip, p_mix: mix }))
      const best = stacksOf(made.items).flatMap((stack) => stack.items)
      setPicked([])
      setResult({
        title: t(FUSION.allDone, { count: made.count }),
        note: best.length > SCENE_SIZE ? t(FUSION.allBest) : undefined,
        used: pair,
        opening: openingOf(best.slice(0, SCENE_SIZE), items),
      })
    })
  }
  const pick = (item: Item) => {
    setPicked(place(chosen, item, jokers).map(({ id }) => id))
    if (chosen.length === 0) window.scrollTo({ top: 0 })
  }
  const take = (gone: readonly Item[]) => setPicked(picked.filter((id) => gone.every((item) => item.id !== id)))

  return (
    <div className="flex flex-col gap-4">
      <p className="text-soft">{t(FUSION.intro)}</p>
      <ErrorNote error={error} />
      <FusionTable chosen={chosen} busy={busy} total={total} onTake={take} onClear={() => setPicked([])} onFuse={chance > 0 && chance < 100 ? () => setRolling(true) : fuse} onFuseAll={() => setAsking(true)} />
      <JokerRow jokers={jokers} chosen={chosen} busy={busy} onPick={pick} />
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-2xl">
          {t(FUSION.cards)} <span className="text-soft tabular-nums">({listed.length})</span>
        </h2>
        <CardFilterBar filters={filters} onChange={setFilters} without={['locked', 'used']} />
        {listed.length === 0 ? (
          <p className="py-8 text-center text-lg text-soft">{t(ready ? FUSION.ready : chosen.length > 0 ? FUSION.noMatch : FUSION.empty)}</p>
        ) : (
          <ul className="grid grid-cols-3 gap-x-4 gap-y-5 p-2 sm:grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))]">
            {listed.slice(0, limit).map(({ item, count }) => (
              <li key={item.id}>
                <ItemCard item={item} count={count} disabled={busy} onClick={() => pick(item)} />
              </li>
            ))}
          </ul>
        )}
        {listed.length > limit && (
          <Button tone="plain" onClick={() => setLimit(limit + PAGE)} className="self-center">
            {t(FILTERS.more, { count: listed.length - limit })}
          </Button>
        )}
      </section>
      {asking && <FuseAllDialog items={items} onConfirm={fuseAll} onClose={() => setAsking(false)} />}
      {rolling && (
        <Dialog title={t(FUSION.rollTitle)} onClose={() => setRolling(false)}>
          <p className="max-w-xl text-lg">{t(FUSION.rollText, { count: chance, rest: 100 - chance })}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button tone="gold" onClick={fuse}>
              {t(FUSION.roll)}
            </Button>
            <Button tone="plain" onClick={() => setRolling(false)}>
              {t(UI.cancel)}
            </Button>
          </div>
        </Dialog>
      )}
      {result && <OpeningScene title={result.title} note={result.note} wrapped={{ used: result.used }} opening={result.opening} onClose={() => setResult(null)} />}
    </div>
  )
}

export function FusionScreen() {
  const { t } = useLang()
  return (
    <Screen title={t(NAV.fuse)} account>
      {({ game }) => <Fusion game={game} />}
    </Screen>
  )
}
