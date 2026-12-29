'use client'

import { useState } from 'react'
import { MAX_LEVEL } from '@/data/levels'
import { COLLECTION } from '@/i18n/collection'
import { PACKS } from '@/i18n/packs'
import { useLang } from '@/i18n/use-lang'
import type { CardKind, Item } from '@/net/types'
import { stacksOf } from '@/state/items'
import { Panel } from './bits'
import { Button } from './button'
import { ITEM_GRID, ItemFace } from './item-card'
import { JokerArt } from './joker-art'
import { Tabs } from './tabs'

interface JokerPanelProps {
  readonly jokers: readonly Item[]
  /** Cartas livres, destravadas e abaixo do nível máximo. */
  readonly cards: readonly Item[]
  readonly busy: boolean
  readonly onUse: (items: readonly Item[]) => void
}

/** Sobe uma carta usando coringas no lugar das cópias que faltam. */
export function JokerPanel({ jokers, cards, busy, onUse }: JokerPanelProps) {
  const { t } = useLang()
  const [kind, setKind] = useState<CardKind>('piloto')
  const options = stacksOf(cards, kind).filter(({ top }) => top.level <= jokers.length)
  return (
    <Panel title={t(PACKS.jokerPanel)} className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <JokerArt className="w-16 shrink-0 rounded-lg border-3 border-night" />
        <p>
          <strong>{jokers.length > 0 ? t(PACKS.jokerCount, { count: jokers.length }) : t(PACKS.jokerNone)}</strong> <span className="text-soft">{t(PACKS.jokerRule, { max: MAX_LEVEL - 1 })}</span>
        </p>
      </div>
      {jokers.length > 0 && (
        <>
          <Tabs
            label={t(COLLECTION.view)}
            value={kind}
            onChange={setKind}
            options={[
              { id: 'piloto', label: t(COLLECTION.pilots) },
              { id: 'peca', label: t(COLLECTION.parts) },
            ]}
          />
          {options.length === 0 ? (
            <p className="text-soft">{t(PACKS.jokerNoCard)}</p>
          ) : (
            <ul className={`${ITEM_GRID} max-h-[34rem] overflow-y-auto p-1`}>
              {options.map(({ key, top, items }) => (
                <li key={key} className="flex flex-col gap-2">
                  <ItemFace item={top} count={items.length} />
                  <Button tone="energy" disabled={busy} onClick={() => onUse([top, ...jokers.slice(0, top.level)])} className="mt-auto">
                    {t(PACKS.jokerUse, { count: top.level })}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Panel>
  )
}
