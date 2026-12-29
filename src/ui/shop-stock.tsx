'use client'

import { useState } from 'react'
import { RULES } from '@/data/economy'
import type { PackRef } from '@/data/packs'
import { SHOP } from '@/i18n/collection'
import { useLang } from '@/i18n/use-lang'
import type { Stock } from '@/net/types'
import { autoQueue, leftOf, packKey, sortStock, stockTotal, trimQueue } from '@/state/stock'
import { Button } from './button'
import { PackArt } from './pack-art'
import { lookOf } from './shop-offers'

/** Universos e caixas comprados: escolhe até cinco, misturando, e abre todos juntos. */
export function StockPanel({ packs, busy, onOpen }: { packs: readonly Stock[]; busy: boolean; onOpen: (queue: readonly PackRef[]) => Promise<boolean> }) {
  const { t } = useLang()
  const [picked, setPicked] = useState<readonly PackRef[]>([])
  const queue = trimQueue(packs, picked)
  const total = stockTotal(packs)
  if (total === 0) return <p className="panel p-4 text-soft">{t(SHOP.stockEmpty, { count: RULES.packsPerOpening })}</p>

  const next = queue.length > 0 ? queue : autoQueue(packs)
  const full = queue.length >= RULES.packsPerOpening
  return (
    <section aria-label={t(SHOP.stock)} className="panel flex flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:items-center lg:gap-6">
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-2xl leading-tight">
          {t(SHOP.stock)} <span className="text-soft tabular-nums">({total})</span>
        </h2>
        <p className="text-soft">{t(SHOP.stockHint, { count: RULES.packsPerOpening })}</p>
        <ul className="-mx-1 mt-1 flex gap-3 overflow-x-auto px-1 pt-3 pb-1">
          {sortStock(packs).map(({ kind, pack }) => {
            const ref = { kind, pack } as PackRef
            const look = lookOf(ref)
            const left = leftOf(packs, queue, ref)
            return (
              <li key={packKey(ref)} className="w-20 shrink-0 sm:w-24">
                <button
                  type="button"
                  aria-label={t(SHOP.pick, { name: t(look.label), count: left })}
                  disabled={busy || full || left <= 0}
                  onClick={() => setPicked([...queue, ref])}
                  className="relative block w-full cursor-pointer transition-transform hover:-translate-y-1 disabled:cursor-default disabled:hover:translate-y-0"
                >
                  <PackArt look={look} className={left <= 0 ? 'opacity-35 grayscale' : ''} />
                  <span aria-hidden="true" className="absolute -top-2 -right-1.5 z-50 rounded-full border-3 border-ink bg-energy px-1.5 font-bold text-ink tabular-nums">
                    ×{left}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
      <div className="flex shrink-0 flex-col gap-3">
        <ul className="flex gap-1.5">
          {Array.from({ length: RULES.packsPerOpening }, (_, index) => {
            const ref = queue[index]
            return (
              // Cada casa é um lugar fixo da fila.
              <li key={index} className="aspect-[5/7] w-13 sm:w-16">
                {ref ? (
                  <button type="button" aria-label={t(SHOP.unpick, { name: t(lookOf(ref).label) })} disabled={busy} onClick={() => setPicked(queue.filter((_, at) => at !== index))} className="scene-deal block w-full cursor-pointer">
                    <PackArt look={lookOf(ref)} />
                  </button>
                ) : (
                  <span aria-hidden="true" className="flex size-full items-center justify-center rounded-lg border-3 border-dashed border-line font-bold text-soft">
                    {index + 1}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
        <Button tone="gold" disabled={busy} onClick={() => void onOpen(next).then((done) => done && setPicked([]))}>
          {t(SHOP.openCount, { count: next.length })}
        </Button>
      </div>
    </section>
  )
}
