'use client'

import type { CSSProperties } from 'react'
import { useLang } from '@/i18n/use-lang'
import type { Item } from '@/net/types'
import { LENGTH, type Beat, type OpeningKind } from './opening-timeline'
import { halfOf, PackArt, type BoxLook, type PackLook, type UniverseLook } from './pack-art'
import { Galaxy } from './universe-art'

/** Um universo ou caixa que se abre na cena, com o que saiu dele. */
export interface ScenePack {
  readonly look: PackLook
  readonly items: readonly Item[]
}

type Phase = Beat['kind']

export const lengthOf = (milliseconds: number) => ({ '--length': `${milliseconds}ms` }) as CSSProperties

function OpeningBox({ look, phase, charge }: { look: BoxLook; phase: Phase; charge: number }) {
  if (phase === 'romper') {
    return (
      <>
        <span className="scene-pack-body absolute inset-0" style={lengthOf(LENGTH.romper)}>
          <span className="block" style={halfOf('corpo')}>
            <PackArt look={look} />
          </span>
        </span>
        <span className="scene-pack-lid absolute inset-0" style={lengthOf(LENGTH.romper)}>
          <span className="block" style={halfOf('tampa')}>
            <PackArt look={look} />
          </span>
        </span>
      </>
    )
  }
  const motion = phase === 'cair' ? 'scene-pack-drop' : phase === 'carregar' ? 'scene-pack-charge' : 'scale-114 brightness-200'
  return (
    <span className={`block ${motion}`} style={lengthOf(phase === 'cair' ? LENGTH.cair.caixa : charge)}>
      <PackArt look={look} />
    </span>
  )
}

const GALAXY_MOTION: Partial<Record<Phase, string>> = { cair: 'scene-galaxy-in', carregar: 'scene-galaxy-charge', romper: 'scene-galaxy-bang' }

function OpeningGalaxy({ look, phase }: { look: UniverseLook; phase: Phase }) {
  const length = phase === 'cair' ? LENGTH.cair.universo : phase === 'romper' ? LENGTH.romper : LENGTH.carregar.universo
  return (
    <span className={`absolute inset-x-[-22%] top-1/2 block -translate-y-1/2 ${phase === 'romper' ? '' : 'drop-shadow-[0_0_1.5rem_rgb(255_240_210/0.25)]'}`}>
      <Galaxy id={look.id} className={GALAXY_MOTION[phase] ?? 'scale-30 brightness-200'} style={lengthOf(length)} />
    </span>
  )
}

/** Largura de cada pacote por quantidade: cinco cabem em duas fileiras no celular em pé. */
const WIDTH = ['', 'w-48 sm:w-60 short:w-32', 'w-36 sm:w-56 short:w-28', 'w-26 sm:w-48 short:w-28', 'w-32 sm:w-44 short:w-26', 'w-24 sm:w-[16vw] sm:max-w-56 short:w-24'] as const

/** Todos os pacotes que estão sendo abertos, lado a lado e com o nome embaixo. */
export function OpeningPacks({ packs, kind, phase }: { packs: readonly ScenePack[]; kind: OpeningKind; phase: Phase }) {
  const { t } = useLang()
  return (
    <ul className="flex max-w-88 flex-wrap items-center justify-center gap-x-4 gap-y-8 sm:max-w-none sm:flex-nowrap sm:gap-6">
      {packs.map(({ look }, index) => (
        // A ordem não muda durante a cena, e o mesmo universo pode aparecer mais de uma vez.
        <li key={index} className={WIDTH[packs.length] ?? WIDTH[5]}>
          <span data-pack="" className="relative block aspect-[5/7]">
            <span className="block size-full" style={{ '--late': `${index * LENGTH.cairCadaPacote}ms` } as CSSProperties}>
              {look.kind === 'universo' ? <OpeningGalaxy look={look} phase={phase} /> : <OpeningBox look={look} phase={phase} charge={LENGTH.carregar[kind]} />}
            </span>
          </span>
          {look.kind === 'universo' && phase !== 'romper' && (
            <span className="relative mx-auto -mt-[18%] block w-max max-w-full rounded-md bg-ink px-2 py-0.5 text-center font-display text-xl leading-tight uppercase sm:text-3xl short:text-lg">{t(look.label)}</span>
          )}
        </li>
      ))}
    </ul>
  )
}

/** Faz cada carta saltar do ponto em que o pacote dela estourou: sobe, cresce perto da tela e pousa no lugar. */
export function leap(cards: Iterable<Element>, originOf: (index: number) => { x: number; y: number } | undefined, step: number): void {
  let index = 0
  for (const card of cards) {
    const box = card.getBoundingClientRect()
    const from = originOf(index) ?? { x: window.innerWidth / 2, y: window.innerHeight / 2 }
    const [x, y] = [from.x - box.left - box.width / 2, from.y - box.top - box.height / 2]
    const turn = index % 2 ? 1 : -1
    card.animate(
      [
        { transform: `translate(${x}px, ${y}px) scale(0.06) rotate(${turn * 160}deg)`, opacity: 0, easing: 'cubic-bezier(0.1, 0.7, 0.3, 1)' },
        { offset: 0.55, transform: `translate(${x * 0.3}px, ${y * 0.3 - window.innerHeight * 0.14}px) scale(1.45) rotate(${turn * -14}deg)`, opacity: 1, easing: 'cubic-bezier(0.6, 0, 0.8, 0.5)' },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 520, delay: index * step, fill: 'backwards' },
    )
    index += 1
  }
}
