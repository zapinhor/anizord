'use client'

import { useEffect, useLayoutEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react'
import { SHOP } from '@/i18n/collection'
import { PACKS } from '@/i18n/packs'
import { useLang } from '@/i18n/use-lang'
import type { Item } from '@/net/types'
import { nameOf } from '@/state/items'
import { Button } from './button'
import type { Opening } from './opening'
import { leap, lengthOf, OpeningPacks, type ScenePack } from './opening-packs'
import { byTension, dealStep, isMany, LENGTH, type Beat, type OpeningKind } from './opening-timeline'
import { CardFront, colorOf, FlipCard, isExtra, stampOf, tensionOf } from './reveal-card'
import { SwapHands, type Swap } from './swap-hands'
import { Galaxy } from './universe-art'
import { useOpening } from './use-opening'

/** O que se abre: universos e caixas, os itens que vão se fundir ou os dois lados de uma troca. */
export type Wrapped = { readonly packs: readonly ScenePack[] } | { readonly used: readonly Item[] } | { readonly swap: Swap }

/** Com universo e caixa juntos, a cena é a do universo. */
const kindOf = (wrapped: Wrapped): OpeningKind =>
  'packs' in wrapped ? (wrapped.packs.some(({ look }) => look.kind === 'universo') ? 'universo' : 'caixa') : 'used' in wrapped ? 'fusao' : 'troca'
const COLOR = { fusao: '#53FFDF', troca: '#FF93D2' } as const
const HIT_WORD = { universo: PACKS.bang, caixa: PACKS.clang, fusao: PACKS.fused, troca: PACKS.swapped } as const
/** Largura da carta e da fileira por quantidade: cabe em 360 px sem rolar. */
const CARD = [
  '',
  'w-52 sm:w-64',
  'w-36 sm:w-56',
  'w-26 sm:w-48',
  'w-32 sm:w-44',
  'w-[min(6.5rem,calc((100dvh-16rem)/3.3))] sm:w-[min(9rem,calc((100dvh-16rem)/3.3))] lg:w-[min(11rem,calc((100dvh-16rem)/1.6))]',
  'w-[min(6.5rem,calc((100dvh-16rem)/3.3))] sm:w-[min(9rem,calc((100dvh-16rem)/3.3))] lg:w-[min(9rem,calc((100dvh-16rem)/1.6))] xl:w-[min(11rem,calc((100dvh-16rem)/1.6))]',
  'w-[min(6.5rem,calc((100dvh-18rem)/4.8))] sm:w-[min(9rem,calc((100dvh-18rem)/4.8))] lg:w-[min(7.75rem,calc((100dvh-16rem)/1.6))] xl:w-[min(10rem,calc((100dvh-16rem)/1.6))]',
] as const
/** Vários pacotes juntos: tudo na tela durante a cena; no fim, no celular, cartas maiores que rolam, com as melhores em cima. */
const MANY = 'w-[min(calc((100vw-1rem)/6-0.375rem),calc((100dvh-15rem)/9.6))] sm:w-[min(calc((100vw-2rem)/7-0.625rem),calc((100dvh-16rem)/8))] lg:w-[min(calc((100vw-3rem)/var(--columns)-0.625rem),calc((100dvh-18rem)/4.8))] short:w-[min(calc(100vw/13-0.5rem),calc((100dvh-8.5rem)/4.8))]'
const MANY_END = 'w-[calc((100vw-1rem)/4-0.5rem)] sm:w-[calc((100vw-2rem)/7-0.625rem)] lg:w-[min(calc((100vw-3rem)/var(--columns)-0.625rem),calc((100dvh-18rem)/4.8))] short:w-[calc(100vw/10-0.625rem)]'
const SHORT_CARD = 'short:w-[min(8rem,12vw,calc((100dvh-9.5rem)/1.6))]'
const TRIO = 'max-w-84 sm:max-w-xl lg:max-w-none'
const ROW = ['', '', '', '', 'max-w-72 sm:max-w-none', TRIO, TRIO, TRIO] as const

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

/** Abertura em tela cheia: a galáxia gira e explode (ou a caixa cai e estoura), as cartas saltam e viram da mais comum à mais rara. */
export function OpeningScene({ title, note, wrapped, opening, onClose, children }: OpeningSceneProps) {
  const { t } = useLang()
  const dialog = useRef<HTMLDialogElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const source = useRef<HTMLDivElement>(null)
  const kind = kindOf(wrapped)
  const packs = 'packs' in wrapped ? wrapped.packs : null
  const color = packs ? (packs[0]?.look.color ?? COLOR.fusao) : 'used' in wrapped ? COLOR.fusao : COLOR.troca
  // As extras ficam para o fim: são a surpresa.
  const items = useMemo(
    () => [opening.items.filter((item) => !isExtra(item)), opening.items.filter(isExtra)].flatMap((group) => byTension(group, tensionOf)),
    [opening.items],
  )
  const cards = useMemo(() => items.map((item) => ({ rarity: tensionOf(item), color: colorOf(item), stamp: stampOf(item) })), [items])
  const { phase, flipped, skip, front, back, origins } = useOpening(kind, color, cards, packs?.length ?? 1, stage, source)

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  const leapt = useRef(false)
  useLayoutEffect(() => {
    if (phase !== 'sair' || !packs || leapt.current) return
    leapt.current = true
    const owner = new Map(packs.flatMap((pack, index) => pack.items.map(({ id }) => [id, index] as const)))
    leap(stage.current?.querySelectorAll('[data-card]') ?? [], (index) => origins.current[owner.get(items[index]?.id ?? '') ?? 0], dealStep(items.length))
  }, [items, origins, packs, phase])

  const many = isMany(items.length)
  const space = packs?.map(({ look }) => look).find((look) => look.kind === 'universo')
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
        {dealt && space?.kind === 'universo' && (
          <span aria-hidden="true" className="absolute top-[45%] left-1/2 block w-[min(130vw,150dvh)] -translate-1/2 opacity-30">
            <Galaxy id={space.id} />
          </span>
        )}
        <canvas ref={back} aria-hidden="true" className="absolute inset-0 size-full" />
        <h2 className={`relative px-3 pt-5 text-center font-display text-3xl leading-tight transition-opacity duration-300 sm:pt-8 sm:text-5xl short:pt-2 short:text-2xl ${over ? '' : 'opacity-0'}`}>{title}</h2>
        {note && <p className={`relative mx-3 mt-1 line-clamp-3 max-w-2xl shrink-0 rounded-lg bg-ink px-3 text-center text-lg leading-snug sm:mx-auto short:line-clamp-1 transition-opacity duration-300 ${over ? '' : 'opacity-0'}`}>{note}</p>}
        <div className={`relative flex min-h-0 flex-1 px-2 ${many && over ? 'overflow-y-auto overscroll-contain py-3' : 'items-center justify-center'}`}>
          {!dealt && 'swap' in wrapped && (
            <div ref={source} aria-hidden="true" className="scene-table absolute inset-0">
              <SwapHands swap={wrapped.swap} phase={phase} />
            </div>
          )}
          {!dealt && packs && (
            <div ref={source} aria-hidden="true">
              <OpeningPacks packs={packs} kind={kind} phase={phase} />
            </div>
          )}
          {!dealt && 'used' in wrapped && (
            <div ref={source} aria-hidden="true" className="relative aspect-[5/7] w-48 sm:w-60 short:w-32">
              <Merging used={wrapped.used} phase={phase} />
            </div>
          )}
          <ul className={`flex justify-center ${many && over ? 'flex-wrap-reverse sm:flex-wrap short:flex-wrap-reverse!' : 'flex-wrap'} ${many ? 'm-auto gap-1.5 sm:gap-2.5 short:gap-1.5' : `gap-x-3 gap-y-4 sm:gap-5 short:max-w-none short:flex-nowrap short:gap-3 ${ROW[items.length] ?? TRIO}`} ${dealt ? '' : 'invisible absolute'}`} style={{ '--columns': Math.ceil(items.length / 3) } as CSSProperties}>
            {items.map((item, index) => (
              <li
                key={item.id}
                data-card=""
                className={`${many ? (over ? MANY_END : MANY) : `${CARD[items.length] ?? CARD[7]} ${SHORT_CARD}`} transition duration-300 ${dealt && !packs ? 'scene-deal' : ''} ${star && index !== flipped - 1 ? 'opacity-35' : ''} ${star && index === flipped - 1 ? 'z-10' : ''}`}
                style={{ animationDelay: `${index * dealStep(items.length)}ms`, '--turn': `${(index - (items.length - 1) / 2) * 24}deg` } as CSSProperties}
              >
                <span className={`block transition-transform duration-300 ${star && index === flipped - 1 ? (many ? 'scale-220 sm:scale-170' : 'scale-115') : ''}`}>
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
