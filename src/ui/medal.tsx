'use client'

import { ALBUM } from '@/i18n/systems'
import { useLang } from '@/i18n/use-lang'
import type { MedalId } from '@/state/bonus'

const FILL: Readonly<Record<MedalId, string>> = { nenhuma: '#0d0916', bronze: '#d58a4e', prata: '#c9d3de', ouro: '#ffc01c', diamante: '#53ffdf' }

export function Medal({ id }: { id: MedalId }) {
  const { t } = useLang()
  return (
    <span className="inline-flex items-center gap-1.5 font-bold">
      <svg viewBox="0 0 28 32" aria-hidden="true" className="h-7 w-auto" stroke="#0d0916" strokeWidth="2.4" strokeLinejoin="round">
        <path d="M7 1h6l3 10H9zM21 1h-6l-3 10h7z" fill={id === 'nenhuma' ? '#5b4b6b' : '#ff5924'} />
        <path d="M14 9l8.5 4.5v9L14 31l-8.5-8.5v-9z" fill={FILL[id]} />
        {id !== 'nenhuma' && <path d="M14 13v13M9.5 16.5l4.5 3 4.5-3" fill="none" strokeWidth="1.6" />}
      </svg>
      <span className={id === 'nenhuma' ? 'text-soft' : ''}>{t(ALBUM[id])}</span>
    </span>
  )
}
