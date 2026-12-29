'use client'

import { useMemo, useState } from 'react'
import { RULES } from '@/data/economy'
import { FUSION } from '@/i18n/collection'
import { UI } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import type { Item } from '@/net/types'
import { copiesOf, planOf } from '@/state/fusion'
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
  readonly items: readonly Item[]
  /** Recebe as cartas que ficam de fora e se brilhante pode juntar com comum. */
  readonly onConfirm: (skip: readonly string[], mix: boolean) => void
  readonly onClose: () => void
}

/** Mostra carta por carta o que entra e o que sai, e deixa tirar as que a pessoa quer guardar. */
export function FuseAllDialog({ items, onConfirm, onClose }: FuseAllDialogProps) {
  const { t } = useLang()
  const [skip, setSkip] = useState<readonly string[]>([])
  const [mix, setMix] = useState(true)
  const [warned, setWarned] = useState(false)
  const pure = useMemo(() => planOf(items, false), [items])
  const mixed = useMemo(() => planOf(items), [items])
  // As que arriscam o brilho vêm primeiro, para ninguém passar por elas sem ver.
  const plans = mix ? [...mixed].sort((a, b) => b.risky - a.risky) : pure
  const chosen = plans.filter(({ key }) => !skip.includes(key))
  const total = chosen.reduce((sum, { fusions }) => sum + fusions, 0)
  const risky = chosen.reduce((sum, plan) => sum + plan.risky, 0)
  const safe = pure.filter(({ key }) => !skip.includes(key)).length > 0
  const odds = { count: RULES.shinyFusePercent, rest: 100 - RULES.shinyFusePercent }

  if (warned)
    return (
      <Dialog title={t(FUSION.rollTitle)} onClose={onClose}>
        <p className="max-w-xl text-lg">{t(risky === 1 ? FUSION.allRollOne : FUSION.allRollText, { ...odds, fusions: risky })}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Button tone="gold" onClick={() => onConfirm(skip, true)}>
            {t(FUSION.roll)} ({total})
          </Button>
          {safe && (
            <Button tone="cream" onClick={() => onConfirm(skip, false)}>
              {t(FUSION.withoutMix)}
            </Button>
          )}
          <Button tone="plain" onClick={() => setWarned(false)}>
            {t(FUSION.back)}
          </Button>
        </div>
      </Dialog>
    )
  return (
    <Dialog title={t(FUSION.allTitle)} onClose={onClose}>
      <p className="text-lg">{t(FUSION.allText)}</p>
      {mixed.some((plan) => plan.risky > 0) && (
        <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-xl border-3 border-gold bg-night/50 p-3 font-semibold">
          <input type="checkbox" checked={mix} onChange={(event) => setMix(event.target.checked)} className="size-6 shrink-0 cursor-pointer accent-energy" />
          <span>
            {t(FUSION.mix)}
            {risky > 0 && <span className="block text-gold">{t(FUSION.mixCount, { count: risky })}</span>}
          </span>
        </label>
      )}
      {plans.length > 1 && (
        <button type="button" onClick={() => setSkip(skip.length > 0 ? [] : plans.map(({ key }) => key))} className="min-h-11 cursor-pointer font-bold text-gold underline underline-offset-4">
          {t(skip.length > 0 ? FUSION.markAll : FUSION.markNone)}
        </button>
      )}
      <ul className="mt-2 grid gap-3 md:grid-cols-2">
        {plans.map(({ key, used, made, risky: rolls }) => {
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
                <span className="flex flex-col items-center gap-1">
                  <Cards items={made} />
                  {rolls > 0 && <span className="text-center text-sm leading-tight font-bold text-gold">{t(FUSION.risk)}</span>}
                </span>
              </label>
            </li>
          )
        })}
      </ul>
      <div className="sticky -bottom-4 -mx-4 mt-4 -mb-4 flex flex-wrap gap-3 border-t-3 border-night bg-panel p-4">
        <Button tone="gold" disabled={total === 0} onClick={() => (risky > 0 ? setWarned(true) : onConfirm(skip, mix))}>
          {t(FUSION.fuse)} ({total})
        </Button>
        <Button tone="plain" onClick={onClose}>
          {t(UI.cancel)}
        </Button>
      </div>
    </Dialog>
  )
}
