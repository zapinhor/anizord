'use client'

import { PRESTIGE } from '@/i18n/upgrades'
import { useLang } from '@/i18n/use-lang'

/** Selo com o prestígio de um jogador. Quem ainda não recomeçou não tem selo. */
export function PrestigeTag({ level, className = '' }: { level: number; className?: string }) {
  const { t } = useLang()
  if (level < 1) return null
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 rounded-md border-2 border-night bg-gold px-1.5 text-sm leading-snug font-bold text-ink tabular-nums ${className}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
        <path d="M5 12l7-7 7 7M5 19l7-7 7 7" />
      </svg>
      <span aria-hidden="true">{level}</span>
      <span className="sr-only">{t(PRESTIGE.level, { level })}</span>
    </span>
  )
}
