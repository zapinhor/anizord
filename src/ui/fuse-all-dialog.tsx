'use client'

import { useState } from 'react'
import { FUSION } from '@/i18n/collection'
import { UI } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import type { Item } from '@/net/types'
import { copiesOf, type FusionPlan } from '@/state/fusion'
import { nameOf } from '@/state/items'
import { Dialog } from './bits'
import { Button } from './button'
import { ItemFace } from './item-card'

/** Cópias iguais num cartão só, com a quantidade; as brilhantes ficam à parte. */
function Cards({ items }: { items: readonly Item[] }) {
  const groups = [true, false].flatMap((foil) => copiesOf(items.filter(({ special }) => Boolean(special) === foil)))
  return (
    <span className="flex flex-wrap items-center justify-center gap-4">
      {groups.map(({ key, top, items: same }) => (
        <span key={`${key}:${String(top.special)}`} className="w-20 sm:w-24">
          <ItemFace item={top} count={same.length} />
        </span>
      ))}
    </span>
  )
}

interface FuseAllDialogProps {
  readonly plans: readonly FusionPlan[]
  /** Recebe as cartas que ficam de fora. */
  readonly onConfirm: (skip: readonly string[]) => void
  readonly onClose: () => void
}

/** Mostra carta por carta o que entra e o que sai, e deixa tirar as que a pessoa quer guardar. */
export function FuseAllDialog({ plans, onConfirm, onClose }: FuseAllDialogProps) {
  const { t } = useLang()
  const [skip, setSkip] = useState<readonly string[]>([])
  const total = plans.reduce((sum, { key, fusions }) => sum + (skip.includes(key) ? 0 : fusions), 0)
  return (
    <Dialog title={t(FUSION.allTitle)} onClose={onClose}>
      <p className="text-lg">{t(FUSION.allText)}</p>
      {plans.length > 1 && (
        <button type="button" onClick={() => setSkip(skip.length > 0 ? [] : plans.map(({ key }) => key))} className="min-h-11 cursor-pointer font-bold text-gold underline underline-offset-4">
          {t(skip.length > 0 ? FUSION.markAll : FUSION.markNone)}
        </button>
      )}
      <ul className="mt-2 grid gap-3 md:grid-cols-2">
        {plans.map(({ key, used, made }) => {
          const marked = !skip.includes(key)
          return (
            <li key={key}>
              <label className={`relative flex h-full cursor-pointer items-center justify-center gap-4 rounded-xl border-3 bg-night/50 py-4 pr-3 pl-12 ${marked ? 'border-energy' : 'border-transparent opacity-50'}`}>
                <input
                  type="checkbox"
                  checked={marked}
                  onChange={() => setSkip(marked ? [...skip, key] : skip.filter((other) => other !== key))}
                  aria-label={t(FUSION.include, { name: used[0] ? t(nameOf(used[0])) : '' })}
                  className="absolute top-3 left-3 size-6 cursor-pointer accent-energy"
                />
                <Cards items={used} />
                <span aria-hidden="true" className="shrink-0 text-3xl leading-none font-bold text-gold">
                  →
                </span>
                <Cards items={made} />
              </label>
            </li>
          )
        })}
      </ul>
      <div className="sticky -bottom-4 -mx-4 mt-4 -mb-4 flex flex-wrap gap-3 border-t-3 border-night bg-panel p-4">
        <Button tone="gold" disabled={total === 0} onClick={() => onConfirm(skip)}>
          {t(FUSION.fuse)} ({total})
        </Button>
        <Button tone="plain" onClick={onClose}>
          {t(UI.cancel)}
        </Button>
      </div>
    </Dialog>
  )
}
