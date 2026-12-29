'use client'

import { useState } from 'react'
import { MAX_LEVEL } from '@/data/levels'
import { COLLECTION, FUSION } from '@/i18n/collection'
import { NAV, UI } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { CardKind, Item } from '@/net/types'
import { isFree, pairsOf, stacksOf } from '@/state/items'
import { act } from '@/state/session'
import { ErrorNote, Panel } from './bits'
import { Button } from './button'
import { ITEM_GRID, ItemCard, ItemFace } from './item-card'
import { JokerPanel } from './joker-panel'
import { openingOf, type Opening } from './opening'
import { OpeningScene } from './opening-scene'
import { Screen } from './screen'
import { Tabs } from './tabs'
import { useAction } from './use-action'

const MIX_SIZE = 3

function Fusion({ items }: { items: readonly Item[] }) {
  const { t } = useLang()
  const { run, busy, error } = useAction()
  const [kind, setKind] = useState<CardKind>('peca')
  const [picked, setPicked] = useState<readonly string[]>([])
  const [opening, setOpening] = useState<{ used: readonly Item[]; opening: Opening } | null>(null)

  const free = items.filter((item) => isFree(item) && !item.locked)
  const jokers = free.filter((item) => item.kind === 'coringa')
  const usable = free.filter((item) => item.kind !== 'coringa' && item.level < MAX_LEVEL)
  const pairs = pairsOf(usable)
  const chosen = picked.flatMap((id) => usable.find((item) => item.id === id) ?? [])
  const first = chosen[0]
  const ready = chosen.length === MIX_SIZE

  const fuse = (used: readonly Item[]) =>
    void run(async () => {
      const result = await act(() => rpc('fuse', { p_items: used.map(({ id }) => id) }))
      setPicked([])
      setOpening({ used, opening: openingOf(result.items, items) })
    })
  const toggle = (item: Item, selected: boolean) =>
    setPicked(selected ? chosen.filter(({ ref }) => ref !== item.ref).map(({ id }) => id) : [...chosen.map(({ id }) => id), item.id])

  return (
    <div className="flex flex-col gap-4">
      <ErrorNote error={error} />
      <Panel title={t(FUSION.ready)} className="flex flex-col gap-3">
        <p className="text-soft">
          {t(FUSION.readyText)} {t(FUSION.gone)}
        </p>
        {pairs.length === 0 ? (
          <p>{t(FUSION.noPairs)}</p>
        ) : (
          <ul className={ITEM_GRID}>
            {pairs.flatMap((same) =>
              same[0] ? (
                <li key={same[0].id} className="flex flex-col gap-2">
                  <ItemFace item={same[0]} count={same.length} />
                  <Button tone="energy" disabled={busy} onClick={() => fuse(same.slice(0, 2))}>
                    {t(FUSION.fusePair)}
                  </Button>
                </li>
              ) : (
                []
              ),
            )}
          </ul>
        )}
      </Panel>
      <JokerPanel jokers={jokers} cards={usable} busy={busy} onUse={fuse} />
      <Panel title={t(FUSION.mix)} className="flex flex-col gap-4">
        <p className="text-soft">
          {t(FUSION.mixText)} {t(FUSION.gone)}
        </p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: MIX_SIZE }, (_, index) => {
            const item = chosen[index]
            return item ? (
              <ItemCard key={item.id} item={item} selected onClick={() => toggle(item, true)} />
            ) : (
              <div key={index} className="flex min-h-44 flex-col items-center justify-center rounded-xl border-3 border-dashed border-line p-2 text-center">
                <span className="font-bold">{t(FUSION.slot, { number: index + 1 })}</span>
                <span className="text-soft">{t(FUSION.emptySlot)}</span>
              </div>
            )
          })}
          <div className="halftone flex min-h-44 flex-col items-center justify-center rounded-xl border-3 border-night p-2 text-center text-ink">
            <span className="font-bold">{t(FUSION.result)}</span>
            <span aria-hidden="true" className="font-display text-6xl">
              ?
            </span>
            {first && (
              <span className="leading-tight font-semibold">
                {t(first.kind === 'piloto' ? FUSION.randomPilot : FUSION.randomPart)}, {t(UI.level, { level: first.level + 1 }).toLowerCase()}
              </span>
            )}
          </div>
        </div>
        {chosen.some(({ bound }) => bound) && <p>{t(FUSION.boundNote)}</p>}
        <div className="flex flex-wrap gap-3">
          <Button tone="energy" disabled={!ready || busy} onClick={() => fuse(chosen)}>
            {t(FUSION.fuse)}
          </Button>
          <Button tone="plain" disabled={chosen.length === 0 || busy} onClick={() => setPicked([])}>
            {t(FUSION.clear)}
          </Button>
        </div>
        <Tabs
          label={t(COLLECTION.view)}
          value={kind}
          onChange={(next) => {
            setKind(next)
            setPicked([])
          }}
          options={[
            { id: 'peca', label: t(COLLECTION.parts) },
            { id: 'piloto', label: t(COLLECTION.pilots) },
          ]}
        />
        <ul className={ITEM_GRID}>
          {stacksOf(usable, kind).map(({ key, items: same, top }) => {
            const selected = chosen.some(({ ref, level }) => ref === top.ref && level === top.level)
            const blocked = !selected && (ready || (first !== undefined && first.level !== top.level))
            return (
              <li key={key}>
                <ItemCard item={top} count={same.length} selected={selected} disabled={blocked || busy} onClick={() => toggle(top, selected)} />
              </li>
            )
          })}
        </ul>
      </Panel>
      {opening && <OpeningScene title={t(FUSION.done)} wrapped={{ used: opening.used }} opening={opening.opening} onClose={() => setOpening(null)} />}
    </div>
  )
}

export function FusionScreen() {
  const { t } = useLang()
  return (
    <Screen title={t(NAV.fuse)} account>
      {({ game }) => <Fusion items={game.items} />}
    </Screen>
  )
}
