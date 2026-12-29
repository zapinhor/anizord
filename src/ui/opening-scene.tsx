'use client'

import { useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react'
import { SHOP } from '@/i18n/collection'
import { PACKS } from '@/i18n/packs'
import { useLang } from '@/i18n/use-lang'
import type { Item } from '@/net/types'
import { nameOf } from '@/state/items'
import { Button } from './button'
import { byTension, LENGTH, type Beat, type OpeningKind } from './opening-timeline'
import { halfOf, PackArt, type PackLook } from './pack-art'
import type { Opening } from './opening'
import { CardFront, colorOf, FlipCard, isExtra, stampOf, tensionOf } from './reveal-card'
import { SwapHands, type Swap } from './swap-hands'
import { useOpening } from './use-opening'

/** O que se abre: uma embalagem, os itens que vão se fundir ou os dois lados de uma troca. */
export type Wrapped = { readonly look: PackLook } | { readonly used: readonly Item[] } | { readonly swap: Swap }

const kindOf = (wrapped: Wrapped): OpeningKind => ('look' in wrapped ? wrapped.look.kind : 'used' in wrapped ? 'fusao' : 'troca')
const COLOR = { fusao: '#53FFDF', troca: '#FF93D2' } as const
const HIT_WORD = { pacote: PACKS.rip, caixa: PACKS.clang, fusao: PACKS.fused, troca: PACKS.swapped } as const
/** Largura da carta e da fileira por quantidade: cabe em 360 px sem rolar. */
const CARD = [
  '',
  'w-52 sm:w-64',
  'w-36 sm:w-56',
  'w-26 sm:w-48',
  'w-32 sm:w-44',
  'w-[min(6.5rem,calc((100dvh-16rem)/3.3))] sm:w-[min(9rem,calc((100dvh-16rem)/3.3))] lg:w-[min(11rem,calc((100dvh-16rem)/1.6))]',
  'w-[min(6.5rem,calc((100dvh-16rem)/3.3))] sm:w-[min(9rem,calc((100dvh-16rem)/3.3))] lg:w-[min(9rem,calc((100dvh-16rem)/1.6))] xl:w-[min(11rem,calc((100dvh-16rem)/1.6))]',
  'w-[min(6.5rem,calc((100dvh-16rem)/4.8))] sm:w-[min(9rem,calc((100dvh-16rem)/4.8))] lg:w-[min(7.75rem,calc((100dvh-16rem)/1.6))] xl:w-[min(10rem,calc((100dvh-16rem)/1.6))]',
] as const
const SHORT_CARD = 'short:w-[min(8rem,12vw,calc((100dvh-9.5rem)/1.6))]'
const TRIO = 'max-w-84 sm:max-w-xl lg:max-w-none'
const ROW = ['', '', '', '', 'max-w-72 sm:max-w-none', TRIO, TRIO, TRIO] as const

const lengthOf = (milliseconds: number) => ({ '--length': `${milliseconds}ms` }) as CSSProperties

function Pack({ look, phase }: { look: PackLook; phase: Beat['kind'] }) {
  const open = phase === 'romper'
  if (open) {
    return (
      <>
        <span className="scene-pack-body absolute inset-0" style={lengthOf(LENGTH.romper)}>
          <span className="block" style={halfOf(look.kind, 'corpo')}>
            <PackArt look={look} />
          </span>
        </span>
        <span className="scene-pack-lid absolute inset-0" style={lengthOf(LENGTH.romper)}>
          <span className="block" style={halfOf(look.kind, 'tampa')}>
            <PackArt look={look} />
          </span>
        </span>
      </>
    )
  }
  const motion = phase === 'cair' ? 'scene-pack-drop' : phase === 'carregar' ? 'scene-pack-charge' : 'scale-114 brightness-200'
  return (
    <span className={`block ${motion}`} style={lengthOf((phase === 'cair' ? LENGTH.cair : LENGTH.carregar)[look.kind])}>
      <PackArt look={look} />
    </span>
  )
}

function Merging({ used, phase }: { used: readonly Item[]; phase: Beat['kind'] }) {
  if (phase === 'romper') return null
  return used.map((item, index) => {
    const side = index - (used.length - 1) / 2
    const style = { ...lengthOf((phase === 'cair' ? LENGTH.cair : LENGTH.carregar).fusao), '--x': `${side * 108}%`, '--turn': `${side * 14}deg` } as CSSProperties
    return (
      <span key={item.id} className={`absolute inset-x-[18%] top-1/2 -mt-[48%] ${phase === 'segurar' ? 'hidden' : ''}`}>
        <span className={`relative block aspect-[2/3] ${phase === 'cair' ? 'scene-merge-in' : 'scene-merge-charge'}`} style={style}>
          <CardFront item={item} />
        </span>
      </span>
    )
  })
}

const Word = ({ text, color, className = '' }: { text: string; color?: string; className?: string }) => (
  <span aria-hidden="true" style={{ color }} className={`scene-stamp scene-word pointer-events-none absolute left-1/2 z-20 -translate-x-1/2 font-display text-7xl whitespace-nowrap uppercase sm:text-9xl short:text-7xl ${className}`}>
    {text}
  </span>
)

interface OpeningSceneProps {
  readonly title: string
  /** Linha abaixo do título, no fim. */
  readonly note?: string
  readonly wrapped: Wrapped
  readonly opening: Opening
  readonly onClose: () => void
  /** Botões do fim, antes de "Guardar". */
  readonly children?: ReactNode
}

/** Abertura em tela cheia: a embalagem cai, carrega, rasga, e as cartas viram da mais comum à mais rara. */
export function OpeningScene({ title, note, wrapped, opening, onClose, children }: OpeningSceneProps) {
  const { t } = useLang()
  const dialog = useRef<HTMLDialogElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const source = useRef<HTMLDivElement>(null)
  const kind = kindOf(wrapped)
  const color = 'look' in wrapped ? wrapped.look.color : 'used' in wrapped ? COLOR.fusao : COLOR.troca
  // As extras ficam para o fim: são a surpresa.
  const items = useMemo(
    () => [opening.items.filter((item) => !isExtra(item)), opening.items.filter(isExtra)].flatMap((group) => byTension(group, tensionOf)),
    [opening.items],
  )
  const cards = useMemo(() => items.map((item) => ({ rarity: tensionOf(item), color: colorOf(item), stamp: stampOf(item) })), [items])
  const { phase, flipped, skip, front, back } = useOpening(kind, color, cards, stage, source)

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  const over = phase === 'fim'
  const dealt = phase === 'sair' || phase === 'virar' || over
  const current = phase === 'virar' ? cards[flipped - 1] : undefined
  const star = current?.stamp ? current : undefined
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        if (over) onClose()
        else skip()
      }}
      onClose={() => {
        // No segundo Esc seguido o navegador fecha sem passar pelo onCancel.
        if (!dialog.current?.open) onClose()
      }}
      className="scene-dialog m-0 h-dvh max-h-none w-dvw max-w-none overflow-hidden bg-transparent p-0 text-white backdrop:bg-night"
    >
      <div ref={stage} className="absolute inset-0 flex flex-col">
        <div aria-hidden="true" className="scene-dots absolute inset-0 opacity-35" style={{ color: star?.color ?? color }} />
        <canvas ref={back} aria-hidden="true" className="absolute inset-0 size-full" />
        <h2 className={`relative px-3 pt-5 text-center font-display text-3xl leading-tight transition-opacity duration-300 sm:pt-8 sm:text-5xl short:pt-2 short:text-2xl ${over ? '' : 'opacity-0'}`}>{title}</h2>
        {note && <p className={`relative mx-3 mt-1 line-clamp-3 max-w-2xl shrink-0 rounded-lg bg-ink px-3 text-center text-lg leading-snug sm:mx-auto short:line-clamp-1 transition-opacity duration-300 ${over ? '' : 'opacity-0'}`}>{note}</p>}
        <div className="relative flex min-h-0 flex-1 items-center justify-center px-2">
          {!dealt && 'swap' in wrapped && (
            <div ref={source} aria-hidden="true" className="scene-table absolute inset-0">
              <SwapHands swap={wrapped.swap} phase={phase} />
            </div>
          )}
          {!dealt && !('swap' in wrapped) && (
            <div ref={source} aria-hidden="true" className="relative aspect-[5/7] w-48 sm:w-60 short:w-32">
              {'look' in wrapped ? <Pack look={wrapped.look} phase={phase} /> : <Merging used={wrapped.used} phase={phase} />}
            </div>
          )}
          <ul className={`flex flex-wrap justify-center gap-x-3 gap-y-4 sm:gap-5 short:max-w-none short:flex-nowrap short:gap-3 ${ROW[items.length] ?? TRIO} ${dealt ? '' : 'invisible absolute'}`}>
            {items.map((item, index) => (
              <li
                key={item.id}
                data-card=""
                className={`${CARD[items.length] ?? CARD[7]} ${SHORT_CARD} transition duration-300 ${dealt ? 'scene-deal' : ''} ${star && index !== flipped - 1 ? 'opacity-35' : ''} ${star && index === flipped - 1 ? 'z-10' : ''}`}
                style={{ animationDelay: `${index * LENGTH.sairCadaCarta}ms`, '--turn': `${(index - (items.length - 1) / 2) * 24}deg` } as CSSProperties}
              >
                <span className={`block transition-transform duration-300 ${star && index === flipped - 1 ? 'scale-115' : ''}`}>
                  <FlipCard item={item} fresh={item.kind === 'coringa' ? undefined : opening.fresh?.has(item.id)} shown={index < flipped} />
                </span>
              </li>
            ))}
          </ul>
          {phase === 'romper' && <Word text={t(HIT_WORD[kind])} className="top-[28%] text-gold" />}
          {star?.stamp && <Word key={flipped} text={t(star.stamp)} color={star.color} className="top-[4%]" />}
        </div>
        <div className="relative flex min-h-36 flex-wrap content-start items-start justify-center gap-3 px-3 pt-3 pb-6 short:min-h-0 short:pt-1 short:pb-3">
          {over ? (
            <>
              {children}
              <Button tone="cream" autoFocus onClick={onClose}>
                {t(SHOP.keep)}
              </Button>
              <p role="status" className="sr-only">
                {t(PACKS.result, { names: items.map((item) => t(nameOf(item))).join(', ') })}
              </p>
            </>
          ) : (
            <Button tone="plain" onClick={skip}>
              {t(PACKS.skip)}
            </Button>
          )}
        </div>
        <canvas ref={front} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />
        {phase === 'romper' && <div aria-hidden="true" className="scene-flash pointer-events-none absolute inset-0 bg-cream" />}
      </div>
    </dialog>
  )
}
