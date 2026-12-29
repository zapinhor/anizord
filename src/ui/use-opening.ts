'use client'

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { play } from '@/audio/engine'
import { bang, charge, clang, deal, drop, FLIP, hands, merge, orbit, swap, warp } from '@/audio/sounds'
import { RARITY_IDS, type RarityId } from '@/data/rarities'
import { useReducedMotion } from '@/state/preferences'
import { beatsOf, LENGTH, type Beat, type OpeningKind } from './opening-timeline'
import { useParticles } from './use-particles'

const CREAM = '#FFF0D2'
const GATHER_EVERY = 70
/** Mais do que isto de baralho sendo dado vira barulho. */
const DEAL_SOUNDS = 10
const HIT = { universo: bang, caixa: clang, fusao: merge, troca: swap } as const
const ENTER = { universo: warp, caixa: drop, fusao: deal(2), troca: hands } as const

export interface OpeningCard {
  readonly rarity: RarityId
  readonly color: string
}

interface Scene {
  readonly phase: Beat['kind']
  /** Quantas cartas já viraram. */
  readonly flipped: number
}

const centerOf = (element: Element | null | undefined) => {
  const box = element?.getBoundingClientRect()
  return box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : { x: window.innerWidth / 2, y: window.innerHeight * 0.42 }
}

interface Point {
  readonly x: number
  readonly y: number
}

/** Centro de cada pacote na tela ou, sem pacote, do que estiver no palco. */
function sourcesOf(source: HTMLElement | null): Point[] {
  const packs = [...(source?.querySelectorAll('[data-pack]') ?? [])]
  return packs.length > 0 ? packs.map(centerOf) : [centerOf(source)]
}

/** Conduz a cena: a cada momento toca o som, solta as partículas e diz à tela o que mostrar. */
export function useOpening(kind: OpeningKind, color: string, cards: readonly OpeningCard[], packs: number, stage: RefObject<HTMLElement | null>, source: RefObject<HTMLElement | null>) {
  const calm = useReducedMotion()
  const front = useParticles()
  const back = useParticles()
  const [scene, setScene] = useState<Scene>(() => (calm ? { phase: 'fim', flipped: cards.length } : { phase: 'cair', flipped: 0 }))
  const stop = useRef<() => void>(() => undefined)
  /** De onde cada pacote estourou, para as cartas saltarem de lá. */
  const origins = useRef<readonly Point[]>([])
  const [ahead, behind] = [front.particles, back.particles]
  /** Os dados da abertura não mudam depois que a cena começa. */
  const script = useRef({ kind, color, cards, packs })

  useEffect(() => {
    if (calm) return
    const { kind: from, color: main, cards: drawn, packs: count } = script.current
    const best = RARITY_IDS.find((id) => drawn.some(({ rarity }) => rarity === id)) ?? 'comum'
    const omen = best === 'lendario' || best === 'epico' ? (drawn.find(({ rarity }) => rarity === best)?.color ?? main) : null
    const timers: number[] = []
    let gathering = 0
    let hush: () => void = () => undefined

    const shake = (force: number) =>
      stage.current?.animate(
        [1, -0.8, 0.6, -0.4, 0.2, 0].map((share, index) => ({ transform: `translate(${share * force}px, ${(index % 2 ? -1 : 1) * share * force * 0.6}px)` })),
        { duration: 380, easing: 'linear' },
      )

    const gather = () => {
      const length = LENGTH.carregar[from]
      hush = play((from === 'troca' ? orbit : charge)(length / 1000))
      const began = performance.now()
      let lit = false
      gathering = window.setInterval(() => {
        const share = Math.min(1, (performance.now() - began) / length)
        const spots = sourcesOf(source.current)
        // Perto do fim, a cor da melhor carta entrega que vem coisa boa.
        const colors = omen && share > 0.55 ? [omen, omen, CREAM] : [main, CREAM]
        for (const { x, y } of spots) ahead.gather(x, y, colors, Math.ceil((3 + share * 8) / spots.length), (190 + share * 120) / Math.sqrt(spots.length))
        if (lit || share < 0.5) return
        lit = true
        for (const { x, y } of spots) behind.shine(x, y, omen ?? main, 330 / Math.sqrt(spots.length), (length * 0.5) / 1000)
      }, GATHER_EVERY)
    }

    const breakOpen = () => {
      const spots = sourcesOf(source.current)
      const less = Math.sqrt(spots.length)
      origins.current = spots
      play(HIT[from])
      for (const { x, y } of spots) {
        behind.ring(x, y, CREAM, 420 / less)
        behind.ring(x, y, omen ?? main, 250 / less, 0.4)
        behind.shine(x, y, omen ?? main, 520 / less, 0.7)
        ahead.burst(x, y, [main, omen ?? main, CREAM, '#53FFDF'], Math.round(54 / less), 980)
      }
      shake(13)
    }

    const flip = (index: number) => {
      const card = drawn[index]
      if (!card) return
      play(FLIP[card.rarity])
      const { x, y } = centerOf(stage.current?.querySelectorAll('[data-card]')[index])
      behind.dim()
      if (card.rarity === 'comum') return
      const loud = card.rarity === 'lendario'
      ahead.burst(x, y, [card.color, CREAM], loud ? 70 : card.rarity === 'epico' ? 30 : 12, loud ? 900 : 560)
      if (card.rarity === 'raro') return
      behind.shine(x, y, card.color, loud ? 560 : 300)
      behind.ring(x, y, card.color, loud ? 480 : 260)
      if (loud) {
        behind.ring(x, y, CREAM, 300, 0.4)
        shake(16)
      }
    }

    const enter = (beat: Beat) => {
      if (beat.kind === 'cair') play(ENTER[from])
      else if (beat.kind === 'carregar') gather()
      else if (beat.kind === 'segurar') {
        window.clearInterval(gathering)
        hush()
      } else if (beat.kind === 'romper') breakOpen()
      else if (beat.kind === 'sair') play(deal(Math.min(DEAL_SOUNDS, drawn.length)))
      else if (beat.kind === 'virar') flip(beat.index)
      setScene((now) => ({ phase: beat.kind, flipped: beat.kind === 'virar' ? beat.index + 1 : beat.kind === 'fim' ? drawn.length : now.flipped }))
    }

    for (const beat of beatsOf(from, drawn.map(({ rarity }) => rarity), count)) timers.push(window.setTimeout(() => enter(beat), beat.at))
    const halt = () => {
      timers.forEach((timer) => window.clearTimeout(timer))
      window.clearInterval(gathering)
      hush()
    }
    stop.current = () => {
      halt()
      ahead.clear()
      behind.clear()
      play(FLIP[best])
      setScene({ phase: 'fim', flipped: drawn.length })
    }
    return halt
  }, [ahead, behind, calm, source, stage])

  const skip = useCallback(() => stop.current(), [])
  return { ...scene, skip, origins, front: front.canvas, back: back.canvas }
}
