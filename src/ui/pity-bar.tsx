'use client'

import { RULES } from '@/data/economy'
import { WHEEL_TEXT } from '@/i18n/wheel'
import { useLang } from '@/i18n/use-lang'

/** Quantos pacotes faltam, no pior caso, para um coringa de especial. */
export function PityBar({ count }: { count: number }) {
  const { t } = useLang()
  const left = Math.max(1, RULES.pityPacks - count)
  return (
    <div className="panel flex flex-col gap-1.5 px-4 py-3">
      <p className="flex flex-wrap items-baseline justify-between gap-x-4">
        <strong>{t(WHEEL_TEXT.pity, { count: left })}</strong>
        <span className="text-soft tabular-nums">
          {Math.min(count, RULES.pityPacks)}/{RULES.pityPacks}
        </span>
      </p>
      <span aria-hidden="true" className="block h-3 overflow-hidden rounded-full bg-night">
        <span className="block h-full origin-left rounded-full bg-[#C45CFF] transition-transform duration-500" style={{ transform: `scaleX(${Math.min(1, count / RULES.pityPacks)})` }} />
      </span>
      <p className="text-sm text-soft">{t(WHEEL_TEXT.pityNote)}</p>
    </div>
  )
}
