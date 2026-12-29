'use client'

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
    <div className="flex flex-wrap items-center justify-center gap-4">
      {groups.map(({ key, top, items: same }) => (
        <div key={`${key}:${String(top.special)}`} className="w-20 sm:w-24">
          <ItemFace item={top} count={same.length} />
        </div>
      ))}
    </div>
  )
}

interface FuseAllDialogProps {
  readonly plans: readonly FusionPlan[]
  readonly total: number
  readonly onConfirm: () => void
  readonly onClose: () => void
}

/** Mostra carta por carta o que entra e o que sai, antes de fundir todas. */
export function FuseAllDialog({ plans, total, onConfirm, onClose }: FuseAllDialogProps) {
  const { t } = useLang()
  return (
    <Dialog title={t(FUSION.allTitle)} onClose={onClose}>
      <p className="text-lg">{t(FUSION.allText, { count: total })}</p>
      <ul className="mt-4 grid gap-3 md:grid-cols-2">
        {plans.map(({ key, used, made }) => (
          <li key={key} aria-label={used[0] ? t(nameOf(used[0])) : undefined} className="flex items-center justify-center gap-4 rounded-xl bg-night/50 px-3 py-4">
            <Cards items={used} />
            <span aria-hidden="true" className="shrink-0 text-3xl leading-none font-bold text-gold">
              →
            </span>
            <Cards items={made} />
          </li>
        ))}
      </ul>
      <div className="sticky -bottom-4 -mx-4 mt-4 -mb-4 flex flex-wrap gap-3 border-t-3 border-night bg-panel p-4">
        <Button tone="gold" onClick={onConfirm}>
          {t(FUSION.all)} ({total})
        </Button>
        <Button tone="plain" onClick={onClose}>
          {t(UI.cancel)}
        </Button>
      </div>
    </Dialog>
  )
}
