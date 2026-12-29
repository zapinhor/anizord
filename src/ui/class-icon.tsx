import type { ClassId } from '@/data/classes'
import { SET_IDS, SETS } from '@/data/sets'
import { INK, paintOf } from '@/render/palette'

/** Símbolos originais de cada poder, no traço do jogo. */
const SHAPES: Readonly<Record<ClassId, string>> = {
  ataque: 'M43 5l-2 12-20 18-8-8L31 7zM8 25l15 15M15 33l-9 9',
  velocidade: 'M28 4L10 27h12l-4 17 20-25H26z',
  laser: 'M6 24c9-13 27-13 36 0-9 13-27 13-36 0zM24 17a7 7 0 1 0 .1 0z',
  magia: 'M24 4l5 14 15 6-15 6-5 14-5-14-15-6 15-6z',
  maldicao: 'M9 22C9 10 16 5 24 5s15 5 15 17v8h-6v10H15V30H9zM17 20v5M31 20v5M21 40v-6M27 40v-6',
  cura: 'M18 6h12v12h12v12H30v12H18V30H6V18h12z',
  resistencia: 'M24 4l17 6v14c0 10-7 16-17 20C14 40 7 34 7 24V10zM24 12v24',
  caos: 'M8 14l16-8 16 8v20l-16 8-16-8zM8 14l16 9 16-9M24 23v19M16 27v.5M32 32v.5M24 14v.5',
}

export function ClassIcon({ id, className = 'size-6' }: { id: ClassId; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
      <path d={SHAPES[id]} />
    </svg>
  )
}

/** Símbolo grande dos cartões, com a tinta do set que combina com o poder. */
export function ClassBadge({ id, className = '' }: { id: ClassId; className?: string }) {
  const set = SET_IDS.find((option) => SETS[option].power === id) ?? 'guardiao'
  const { shade, base, light } = paintOf(set).near
  return (
    <svg viewBox="-3 -3 56 56" aria-hidden="true" className={className} strokeLinejoin="round" strokeLinecap="round">
      <path d={SHAPES[id]} transform="translate(3 3)" fill={INK} stroke={INK} strokeWidth="7" />
      <path d={SHAPES[id]} fill={base} stroke={INK} strokeWidth="6" />
      <path d={SHAPES[id]} fill={base} stroke={shade} strokeWidth="1.5" />
      <path d={SHAPES[id]} fill="none" stroke={light} strokeWidth="1.5" strokeDasharray="16 100" />
    </svg>
  )
}
