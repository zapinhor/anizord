'use client'

import type { CSSProperties } from 'react'
import type { Pilot } from '@/data/pilots'
import { useLang } from '@/i18n/use-lang'
import { GALAXIES, galaxySvg, skySvg, type UniverseId } from '@/render/galaxy'
import { ClassBadge } from './class-icon'
import type { UniverseLook } from './pack-art'
import { PilotPhoto } from './pilot-photo'
import { svgSrc, svgUrl } from './svg-url'

const FRONT_HALF = 'polygon(-5% 50%, 105% 50%, 105% 105%, -5% 105%)'

/** Disco inclinado que gira devagar. "front" traz só a metade da frente, para cobrir o que sai do centro. */
function Disc({ id, front = false }: { id: UniverseId; front?: boolean }) {
  return (
    <span aria-hidden="true" className="absolute inset-0 block" style={{ transform: `rotate(${GALAXIES[id].tilt}deg) scaleY(0.44)`, clipPath: front ? FRONT_HALF : undefined }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- desenho gerado pelo próprio jogo */}
      <img src={svgSrc(`galaxia:${id}`, () => galaxySvg(id))} alt="" className="galaxy-spin block size-full max-w-none" />
    </span>
  )
}

/** Bojo aceso no centro. O universo de maldição tem um buraco no lugar. */
function Core({ id, className = '' }: { id: UniverseId; className?: string }) {
  const { tones, core } = GALAXIES[id]
  const [, , arm, light] = tones
  const background =
    core === 'buraco'
      ? `radial-gradient(closest-side, #0B0713 52%, ${light} 53% 66%, color-mix(in oklab, ${arm} 70%, transparent) 67% 82%, transparent 83%)`
      : `radial-gradient(closest-side, #fff 34%, var(--color-cream) 35% 52%, ${light} 53% 70%, color-mix(in oklab, ${arm} 55%, transparent) 71% 88%, transparent 89%)`
  return <span aria-hidden="true" className={`absolute top-1/2 left-1/2 block aspect-square w-[27%] -translate-1/2 rounded-full ${className}`} style={{ background }} />
}

/** A galáxia solta, sem quadro: é ela que gira e explode na abertura. */
export function Galaxy({ id, className = '', style, coreClass }: { id: UniverseId; className?: string; style?: CSSProperties; coreClass?: string }) {
  return (
    <span className={`relative block aspect-square ${className}`} style={style}>
      <Disc id={id} />
      <Core id={id} className={coreClass} />
    </span>
  )
}

/** Lugar de cada carta no salto: a do meio na frente, as outras abrindo para os lados. Em % do quadro. */
const LEAP = [
  { left: 30, top: 2, width: 40, turn: 4, order: 'z-20' },
  { left: 3, top: 17, width: 31, turn: -17, order: 'z-10' },
  { left: 66, top: 15, width: 31, turn: 19, order: 'z-10' },
] as const

function LeapingCard({ pilot, place, color }: { pilot: Pilot; place: (typeof LEAP)[number]; color: string }) {
  return (
    <span className={`absolute block ${place.order}`} style={{ left: `${place.left}%`, top: `${place.top}%`, width: `${place.width}%`, rotate: `${place.turn}deg` }}>
      <span className="leap-bob block aspect-[2/3] overflow-hidden rounded-[8%] border-[1.6cqw] border-ink bg-cream p-[1.4cqw]" style={{ animationDelay: `${place.left * -40}ms`, background: color }}>
        <PilotPhoto pilot={pilot} className="block size-full rounded-[5%]" />
      </span>
    </span>
  )
}

/** Universo da loja: um quadro de céu com a galáxia, e as cartas pulando para fora dele. */
export function UniverseArt({ look: { id, label, pilots }, className = '' }: { look: UniverseLook; className?: string }) {
  const { t } = useLang()
  const light = GALAXIES[id].tones[3]
  const frame = 'absolute inset-x-0 top-[22%] bottom-0 block overflow-hidden rounded-[5%] border-[2.2cqw]'
  const disc = 'absolute top-[-9%] left-[-11%] block w-[122%] aspect-square'
  return (
    <span className={`relative isolate block aspect-[5/7] ${className}`} style={{ containerType: 'inline-size' }}>
      <span aria-hidden="true" className={`${frame} border-ink bg-cover`} style={{ backgroundImage: svgUrl(`ceu:${id}`, () => skySvg(id)) }}>
        <span className={disc}>
          <Disc id={id} />
        </span>
      </span>
      {pilots.map((pilot, index) => {
        const place = LEAP[index]
        return place && <LeapingCard key={pilot.id} pilot={pilot} place={place} color={light} />
      })}
      <span aria-hidden="true" className={`${frame} z-30 border-transparent`}>
        <span className={disc}>
          <Disc id={id} front />
          <Core id={id} />
        </span>
      </span>
      {id !== 'geral' && <ClassBadge id={id} className="absolute top-[66%] left-[3%] z-40 w-[24%] -rotate-8" />}
      <span className="absolute inset-x-0 bottom-0 z-40 flex h-[13%] items-center justify-center rounded-b-[5cqw] bg-ink text-center font-display text-[13cqw] leading-none text-white uppercase">{t(label)}</span>
    </span>
  )
}
