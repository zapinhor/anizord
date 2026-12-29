'use client'

import { FUSION } from '@/data/balance'
import type { Side } from '@/game/battle/events'
import { FIGHT, STATUS_LABELS } from '@/i18n/battle'
import { useLang } from '@/i18n/use-lang'
import type { SideHud } from '@/render/battle/timeline'
import { ClassIcon } from './class-icon'

interface SidePanelProps {
  readonly side: Side
  readonly name: string
  readonly maxHp: number
  /** Dano por segundo somado das armas. */
  readonly attack: number
  readonly hud: SideHud
}

/** Nome, casco e barra de fusão. O lado direito é espelhado. */
export function SidePanel({ side, name, maxHp, attack, hud }: SidePanelProps) {
  const { t } = useLang()
  const mirrored = side === 'b'
  const share = Math.max(0, hud.hp / maxHp)
  const color = share > 0.5 ? 'bg-energy' : share > 0.25 ? 'bg-gold' : 'bg-alert'
  const bar = (label: string, value: number, max: number, className: string, fill: string) => (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={max} className={`flex overflow-hidden rounded border-2 border-night bg-ink ${mirrored ? 'justify-end' : ''} ${className}`}>
      <span className={`block transition-[width] duration-200 ${fill}`} style={{ width: `${Math.min(100, (100 * value) / max)}%` }} />
    </div>
  )
  return (
    <div className={`flex min-w-0 flex-1 flex-col gap-1 ${mirrored ? 'text-right' : ''}`}>
      <p className="truncate leading-tight font-bold sm:text-xl">{name}</p>
      {bar(t(FIGHT.hull, { name }), hud.hp, maxHp, 'h-5', color)}
      <div className={`flex items-center gap-2 ${mirrored ? 'flex-row-reverse' : ''}`}>
        <span className="text-sm font-bold tabular-nums">
          {hud.hp}/{maxHp}
        </span>
        <span className="flex items-center gap-1 text-sm font-bold text-gold tabular-nums">
          <ClassIcon id="ataque" className="h-4 w-4" />
          <span className="sr-only">{t(FIGHT.attack)}</span>
          {attack}
        </span>
        {bar(t(FIGHT.fusionBar, { name }), hud.charge, FUSION.full, 'h-2.5 min-w-0 flex-1', hud.charge >= FUSION.full || hud.fusing ? 'bg-gold' : 'bg-flame')}
      </div>
      <p className="h-5 truncate text-sm leading-tight font-semibold text-gold">{hud.status.map((status) => t(STATUS_LABELS[status])).join(', ')}</p>
    </div>
  )
}

/** Balão com o golpe da vez ou com a bronca entre os pilotos. */
export function Caption({ side, hud }: { side: Side; hud: SideHud }) {
  const { t } = useLang()
  const text = hud.shout ?? hud.move
  return (
    <p
      className={`max-w-[48%] rounded-lg border-3 border-night px-2.5 py-1 leading-tight font-bold ${text ? '' : 'invisible'} ${hud.shout ? 'bg-white text-ink' : 'bg-gold text-ink'} ${side === 'b' ? 'ml-auto text-right' : ''}`}
    >
      {text ? t(text) : '·'}
    </p>
  )
}
