'use client'

import { UI } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'

/** Lugar guardado enquanto os dados chegam, do tamanho do que vai aparecer. */
export function Skeleton({ count = 3, className = 'h-40', grid = 'grid gap-4 md:grid-cols-2 xl:grid-cols-3' }: { count?: number; className?: string; grid?: string }) {
  const { t } = useLang()
  return (
    <div role="status">
      <span className="sr-only">{t(UI.loading)}</span>
      <div aria-hidden="true" className={grid}>
        {Array.from({ length: count }, (_, index) => (
          <span key={index} className={`skeleton block rounded-2xl border-3 border-night ${className}`} />
        ))}
      </div>
    </div>
  )
}
