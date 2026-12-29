'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { CANDIDATES } from '@/data/candidates'
import { RULES } from '@/data/economy'
import { POSTS } from '@/data/posts'
import { HERO } from '@/i18n/hero'
import { useLang } from '@/i18n/use-lang'
import { useReducedMotion } from '@/state/preferences'
import { endOf } from '@/state/posts'
import { LinkButton } from './button'
import { PilotPhoto } from './pilot-photo'
import { PostScene } from './post-scene'
import { longDuration, useServerNow } from './time'
import { WheelArt } from './wheel-art'

const STAY_MS = 7000
const ARROW = 'flex size-11 cursor-pointer items-center justify-center rounded-xl border-3 border-night bg-ink text-cream hover:text-gold'

interface Slide {
  readonly id: string
  readonly title: string
  readonly text: string
  readonly note?: string
  readonly href: string
  readonly go: string
  readonly art: ReactNode
}

/** Três rostos que podem entrar no jogo. */
function Faces() {
  return (
    <span className="absolute inset-0 flex justify-end gap-2 bg-[#241A5E] p-2 sm:gap-3 sm:p-3">
      {[0, 7, 16].map((index) => {
        const person = CANDIDATES[index]
        return person && <PilotPhoto key={person.id} pilot={{ image: person.image, classId: 'caos' }} className="h-full w-[24%] rounded-xl border-3 border-night sm:w-[17%]" />
      })}
    </span>
  )
}

function useSlides(waiting: number): Slide[] {
  const { t, lang } = useLang()
  const now = useServerNow()
  const events = POSTS.flatMap((post): Slide[] => {
    const left = (endOf(post) ?? 0) - now
    return left > 0 ? [{ id: post.id, title: t(post.name), text: t(HERO.eventText), note: t(HERO.eventEnds, { time: longDuration(left) }), href: '/postos/', go: t(HERO.eventGo), art: <PostScene id={post.id} className="absolute inset-0 size-full" /> }] : []
  })
  return [
    ...events,
    {
      id: 'roleta',
      title: t(HERO.wheelTitle),
      text: t(HERO.wheelText, { price: RULES.wheelPrice.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en') }),
      href: '/loja/?aba=roleta',
      go: t(HERO.wheelGo),
      art: (
        <span className="halftone absolute inset-0 overflow-hidden">
          <WheelArt className="absolute top-[-8%] right-[-6%] h-[150%] sm:right-[4%]" />
        </span>
      ),
    },
    { id: 'comite', title: t(HERO.committeeTitle), text: t(HERO.committeeText, { coins: RULES.voteCoins }), href: '/comite/', go: waiting > 0 ? `${t(HERO.committeeGo)} (${waiting})` : t(HERO.committeeGo), art: <Faces /> },
  ]
}

/** Vitrine do topo: troca sozinha, para no cursor ou no foco, e tem botão de parar. */
export function HomeHero({ waiting }: { waiting: number }) {
  const { t } = useLang()
  const calm = useReducedMotion()
  const slides = useSlides(waiting)
  const [at, setAt] = useState(0)
  const [held, setHeld] = useState(false)
  const [stopped, setStopped] = useState(false)
  const running = !calm && !held && !stopped
  const count = slides.length
  useEffect(() => {
    if (!running) return
    const timer = window.setTimeout(() => setAt((now) => (now + 1) % count), STAY_MS)
    return () => window.clearTimeout(timer)
  }, [at, count, running])

  const slide = slides[at % count]
  if (!slide) return null
  const turn = (by: number) => setAt((at + by + count) % count)
  return (
    <section
      aria-label={t(HERO.label)}
      onPointerEnter={(event) => event.pointerType === 'mouse' && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className="panel relative mb-4 h-72 overflow-hidden sm:h-64"
    >
      <div key={slide.id} className="hero-in absolute inset-0" aria-hidden="true">
        {slide.art}
      </div>
      <div className="relative flex h-full max-w-[88%] flex-col items-start justify-end gap-2 p-3 sm:max-w-md sm:justify-center sm:p-5">
        <h2 className="rounded-lg border-3 border-ink bg-cream px-2.5 font-display text-3xl leading-tight text-ink sm:text-4xl">{slide.title}</h2>
        <p className="rounded-lg bg-ink px-2.5 py-1 leading-snug font-semibold sm:text-lg">
          {slide.text} {slide.note && <span className="text-gold tabular-nums">{slide.note}.</span>}
        </p>
        <LinkButton href={slide.href} tone="gold">
          {slide.go}
        </LinkButton>
      </div>
      <div className="absolute top-3 right-3 flex gap-1.5 sm:top-auto sm:bottom-3">
        <button type="button" aria-label={t(HERO.previous)} onClick={() => turn(-1)} className={ARROW}>
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
        {!calm && (
          <button type="button" aria-label={t(stopped ? HERO.resume : HERO.pause)} onClick={() => setStopped(!stopped)} className={ARROW}>
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <path d={stopped ? 'M8 5l10 7-10 7z' : 'M8 5v14M16 5v14'} />
            </svg>
          </button>
        )}
        <button type="button" aria-label={t(HERO.next)} onClick={() => turn(1)} className={ARROW}>
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </section>
  )
}
