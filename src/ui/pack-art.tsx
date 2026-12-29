'use client'

import type { CSSProperties } from 'react'
import type { ClassId } from '@/data/classes'
import { pilotsOfPack, partWeights, type PartPack, type PilotPack } from '@/data/packs'
import type { Pilot } from '@/data/pilots'
import { parsePartRef, type SetId } from '@/data/sets'
import type { SlotId } from '@/data/slots'
import type { GameText } from '@/data/text'
import { useLang } from '@/i18n/use-lang'
import { POWER_COLORS } from '@/render/battle/effects'
import { CREAM, INK } from '@/render/palette'
import { ClassBadge } from './class-icon'
import { PilotPhoto } from './pilot-photo'
import { PartArt } from './robot-art'

export interface PackLook {
  readonly kind: 'pacote' | 'caixa'
  readonly color: string
  readonly label: GameText
  /** Rostos na embalagem, no pacote de pilotos. */
  readonly pilots: readonly Pilot[]
  readonly power?: ClassId
  /** Peça na embalagem, na caixa. */
  readonly part?: { readonly set: SetId; readonly slot: SlotId }
}

const GENERAL = '#FF5924'
const GENERAL_BOX = '#FFC01C'
const BOX_COLORS: Readonly<Record<PartPack['id'], string>> = {
  geral: GENERAL_BOX,
  ataque: POWER_COLORS.ataque,
  defesa: POWER_COLORS.resistencia,
  velocidade: POWER_COLORS.cura,
}

const favourites = (pilots: readonly Pilot[]) => [...pilots].sort((a, b) => b.favourites - a.favourites)

/** O pacote geral mostra três animes diferentes; os outros, o mais popular do poder. */
export function pilotPackLook({ id, label }: PilotPack): PackLook {
  const ranked = favourites(pilotsOfPack(id))
  if (id !== 'geral') return { kind: 'pacote', color: POWER_COLORS[id], label, pilots: ranked.slice(0, 1), power: id }
  const faces = ranked.filter((pilot, index) => ranked.findIndex(({ animeId }) => animeId === pilot.animeId) === index)
  return { kind: 'pacote', color: GENERAL, label, pilots: faces.slice(0, 3) }
}

export function partPackLook(pack: PartPack): PackLook {
  const best = [...partWeights(pack)].sort((a, b) => b.weight - a.weight).find(({ ref }) => parsePartRef(ref)?.slot === 'bracoDireito')
  const part = best && parsePartRef(best.ref)
  return { kind: 'caixa', color: BOX_COLORS[pack.id], label: pack.label, pilots: [], part: part ? { set: part.setId, slot: part.slot } : undefined }
}

export const cycleBoxLook = (label: GameText): PackLook => ({ kind: 'caixa', color: '#53FFDF', label, pilots: [], part: { set: 'socorro', slot: 'cabeca' } })

const TEETH = 10
/** Borda serrilhada de embalagem, de um lado ao outro. */
function teeth(y: number, depth: number, back = false): string {
  const points = Array.from({ length: TEETH * 2 + 1 }, (_, index) => `${4 + (index * 192) / (TEETH * 2)} ${index % 2 ? y : y + depth}`)
  return (back ? points.reverse() : points).join('L')
}

const mix = (color: string, share: number, other: string): CSSProperties => ({ fill: `color-mix(in oklab, ${color} ${share}%, ${other})` })

function Foil({ color }: { color: string }) {
  return (
    <>
      <path d={`M${teeth(4, 7)}L${teeth(276, -7, true)}Z`} style={{ fill: color }} stroke={INK} strokeWidth="6" />
      <path d="M7 34h186v213H7z" style={mix(color, 72, INK)} />
      <path d="M7 34h70L30 247H7z" style={mix(color, 60, CREAM)} />
      <path d="M100 34h16L69 247H53z" style={mix(color, 60, CREAM)} />
      <path d="M7 34h186M7 247h186" stroke={INK} strokeWidth="5" />
      {Array.from({ length: 15 }, (_, index) => (
        <path key={index} d={`M${16 + index * 12} 15v13M${16 + index * 12} 253v12`} stroke={INK} strokeWidth="2.5" opacity="0.45" />
      ))}
    </>
  )
}

function Crate({ color }: { color: string }) {
  return (
    <>
      <path d="M12 38h176v232H12z" style={mix(color, 72, INK)} stroke={INK} strokeWidth="6" />
      <path d="M15 41h24v226H15z" style={{ fill: color }} />
      <path d="M161 41h24v226h-24z" style={mix(color, 52, INK)} />
      <path d="M5 8h190v36H5z" style={{ fill: color }} stroke={INK} strokeWidth="6" />
      {Array.from({ length: 6 }, (_, index) => (
        <path key={index} d={`M${22 + index * 30} 11h14l-13 30H${9 + index * 30}z`} fill={INK} />
      ))}
      {[27, 173].flatMap((x) => [58, 252].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="5" fill={CREAM} stroke={INK} strokeWidth="3.5" />))}
    </>
  )
}

/** Embalagem no traço do jogo. Os rostos são as imagens oficiais. */
export function PackArt({ look, className = '' }: { look: PackLook; className?: string }) {
  const { t } = useLang()
  const { kind, color, label, pilots, power, part } = look
  return (
    <span className={`relative block aspect-[5/7] ${className}`} style={{ containerType: 'inline-size' }}>
      <svg viewBox="0 0 200 280" aria-hidden="true" className="absolute inset-0 size-full overflow-visible" strokeLinejoin="round">
        {kind === 'pacote' ? <Foil color={color} /> : <Crate color={color} />}
      </svg>
      <span className="halftone absolute inset-x-[12%] top-[21%] bottom-[27%] flex items-center justify-center overflow-hidden rounded-[6%] border-[2.5cqw] border-ink">
        {pilots.map((pilot, index) => (
          <span key={pilot.id} className={`h-full min-w-0 flex-1 overflow-hidden ${pilots.length > 1 ? '-skew-x-8' : ''} ${index > 0 ? 'border-l-[2cqw] border-ink' : ''}`}>
            <PilotPhoto pilot={pilot} className={`size-full ${pilots.length > 1 ? 'scale-135 skew-x-8' : ''}`} />
          </span>
        ))}
        {part && <PartArt set={part.set} slot={part.slot} className="w-[88%]" />}
      </span>
      {power && <ClassBadge id={power} className="absolute top-[15%] left-[4%] w-[30%] -rotate-8" />}
      <span className="absolute inset-x-[5%] bottom-[13.5%] flex h-[13%] items-center justify-center bg-ink text-center font-display text-[11.5cqw] leading-[0.95] text-white uppercase">
        {t(label)}
      </span>
    </span>
  )
}

const CUT = Array.from({ length: 9 }, (_, index) => `${100 - index * 12.5}% ${index % 2 ? 14.5 : 17}%`)
const EDGE: Readonly<Record<PackLook['kind'], readonly string[]>> = { pacote: CUT, caixa: ['110% 16.6%', '-10% 16.6%'] }

/** Recorte da tampa e do corpo, para o pacote se abrir em dois. */
export const halfOf = (kind: PackLook['kind'], half: 'tampa' | 'corpo'): CSSProperties => ({
  clipPath: `polygon(${half === 'tampa' ? '-10% -5%, 110% -5%' : '-10% 105%, 110% 105%'}, ${EDGE[kind].join(', ')})`,
})
