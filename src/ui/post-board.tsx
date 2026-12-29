'use client'

import type { CSSProperties } from 'react'
import { CLASSES } from '@/data/classes'
import { RULES } from '@/data/economy'
import { ROMAN } from '@/data/levels'
import type { Post } from '@/data/posts'
import type { GameText } from '@/data/text'
import { PACKS } from '@/i18n/packs'
import { POST } from '@/i18n/places'
import { useLang } from '@/i18n/use-lang'
import type { Item, PostState } from '@/net/types'
import { nameOf } from '@/state/items'
import { endOf, isFull, pointsOf, prizeSplit, readyIn } from '@/state/posts'
import { packLabel } from '@/state/stock'
import { Button } from './button'
import { ClassIcon } from './class-icon'
import { ItemFace } from './item-card'
import { PostScene } from './post-scene'
import { duration, longDuration, useServerNow } from './time'

export const prizeName = ({ prize }: Post): GameText => (prize.kind === 'coringa' ? PACKS.joker : prize.kind === 'brilhante' ? POST.foil : packLabel(prize))

/** Pontos rosa que saem de uma carta e caem na barra. */
function Sparks({ seed }: { seed: number }) {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-0">
      {[0, 1, 2].map((index) => (
        <span key={index} className="post-spark absolute left-1/2 size-2.5 rounded-full border-2 border-night bg-[#FF93D2]" style={{ '--drift': `${(index - 1) * 14}px`, animationDelay: `${(seed * 0.37 + index * 0.8).toFixed(2)}s` } as CSSProperties} />
      ))}
    </span>
  )
}

/** Quanto vem em cada nível, com o de agora aceso. */
function Prizes({ post, level }: { post: Post; level: number }) {
  const { t } = useLang()
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-bold">{t(POST.prizes, { name: t(prizeName(post)) })}</h3>
      <ol className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {post.prizes.map((percent, index) => {
          const { sure, chance } = prizeSplit(percent)
          return (
            <li key={index} aria-current={index + 1 === level || undefined} className={`flex flex-col items-center rounded-lg px-1 py-1.5 text-center leading-tight ${index + 1 === level ? 'bg-gold text-ink' : 'bg-night text-cream'}`}>
              <span className="text-sm font-semibold">{ROMAN[index]}</span>
              <strong aria-hidden="true" className="font-display text-2xl tabular-nums">
                {sure}×
              </strong>
              <span aria-hidden="true" className="min-h-5 text-sm font-semibold tabular-nums">
                {chance > 0 && `+${chance}%`}
              </span>
              <span className="sr-only">{chance > 0 ? t(POST.maybe, { count: sure, chance }) : t(POST.sure, { count: sure })}</span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

const TOOL = 'flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-lg border-2 border-ink bg-ink/90 px-1 text-sm font-bold text-cream hover:text-gold disabled:opacity-50'

interface PostBoardProps {
  readonly post: Post
  readonly state: PostState
  readonly crew: readonly (Item | null)[]
  readonly nextCycleAt: number
  readonly busy: boolean
  readonly onPlace: (slot: number) => void
  readonly onLeave: (slot: number) => void
  readonly onClaim: () => void
}

/** O posto aberto: cenário, equipe, barra com o que entra no próximo ciclo, prazo e prêmios. */
export function PostBoard({ post, state, crew, nextCycleAt, busy, onPlace, onLeave, onClaim }: PostBoardProps) {
  const { t } = useLang()
  const now = useServerNow()
  const full = isFull(state)
  const wait = readyIn(state, now, nextCycleAt, RULES.cycleSeconds)
  const end = endOf(post)
  const shareOf = (points: number) => `scaleX(${Math.min(1, points / state.goal)})`
  return (
    <section aria-label={t(post.name)} className="panel overflow-hidden">
      <div className="relative">
        <PostScene id={post.id} className="absolute inset-0 size-full" />
        <div className="relative flex flex-wrap items-start justify-between gap-2 p-3">
          <h2 className="flex items-center gap-2 rounded-lg border-3 border-ink bg-cream px-2.5 font-display text-2xl leading-snug text-ink sm:text-3xl">
            {t(post.name)}
            <span className="rounded bg-ink px-2 text-lg text-gold">{t(POST.level, { level: ROMAN[state.level - 1] ?? state.level })}</span>
          </h2>
          <span className="rounded-lg border-3 border-ink bg-[#FF93D2] px-2 text-lg font-bold whitespace-nowrap text-ink tabular-nums">{t(POST.rate, { count: state.rate })}</span>
          {end !== null && end > now && <span className="rounded-lg border-3 border-ink bg-flame px-2 font-bold text-ink tabular-nums">{t(POST.ends, { time: longDuration(end - now) })}</span>}
        </div>
        <ul className="relative mx-auto grid max-w-3xl grid-cols-4 gap-2 px-2 pt-8 pb-5 sm:gap-6 sm:px-8 sm:pt-12">
          {post.slots.map((power, index) => {
            const [slot, item] = [index + 1, crew[index]]
            const label = power ? t(CLASSES[power].label) : t(POST.anyPower)
            if (!item) {
              return (
                <li key={slot}>
                  <button
                    type="button"
                    disabled={busy || full}
                    onClick={() => onPlace(slot)}
                    aria-label={`${t(POST.slot, { number: slot, power: label })}. ${t(POST.put)}`}
                    className="flex aspect-[2/3] w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-3 border-dashed border-cream bg-night/75 px-0.5 text-center text-cream transition-transform hover:-translate-y-1 disabled:cursor-default disabled:hover:translate-y-0"
                  >
                    {power ? <ClassIcon id={power} className="size-7 sm:size-10" /> : <span aria-hidden="true" className="font-display text-4xl leading-none">+</span>}
                    <span className="hidden text-sm leading-tight font-bold min-[400px]:block sm:text-base">{label}</span>
                  </button>
                </li>
              )
            }
            const name = t(nameOf(item))
            return (
              <li key={slot} className="flex flex-col gap-2">
                <div className="reward-arrive relative">
                  <ItemFace item={{ ...item, busy: null }} />
                  <span className="absolute -top-3 left-1/2 z-10 -translate-x-1/2 rounded-full border-3 border-ink bg-[#FF93D2] px-1.5 leading-tight font-bold text-ink tabular-nums sm:text-lg">+{pointsOf(item, post, slot, state.level)}</span>
                  {!full && <Sparks seed={index} />}
                </div>
                {!full && (
                  <div className="relative z-10 flex flex-col gap-1 sm:flex-row">
                    <button type="button" disabled={busy} aria-label={t(POST.swapName, { name })} onClick={() => onPlace(slot)} className={TOOL}>
                      {t(POST.swap)}
                    </button>
                    <button type="button" disabled={busy} aria-label={t(POST.leaveName, { name })} onClick={() => onLeave(slot)} className={TOOL}>
                      {t(POST.leave)}
                    </button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </div>
      <div className="flex flex-col gap-4 p-4 sm:p-5">
        <div className="flex flex-col gap-1.5">
          <div role="progressbar" aria-label={t(post.name)} aria-valuemin={0} aria-valuemax={state.goal} aria-valuenow={state.points} className="relative h-6 overflow-hidden rounded-full border-3 border-night bg-night">
            {/* Mais apagado: onde a barra chega na próxima virada. */}
            <div className="absolute inset-0 origin-left bg-[#FF93D2]/35 transition-transform duration-700" style={{ transform: shareOf(state.points + state.rate) }} />
            <div className={`absolute inset-0 origin-left transition-transform duration-700 ${full ? 'bg-gold' : 'bg-[#FF93D2]'}`} style={{ transform: shareOf(state.points) }} />
          </div>
          <p className="flex flex-wrap justify-between gap-x-4 text-lg">
            <strong className="tabular-nums">{t(POST.points, { count: state.points, goal: state.goal })}</strong>
            <span className="font-bold text-gold tabular-nums">{full ? t(POST.full) : wait === null ? t(POST.idle) : t(POST.readyIn, { time: wait >= 48 * 3600 ? longDuration(wait) : duration(wait) })}</span>
          </p>
        </div>
        <Button tone="gold" disabled={busy || !full} onClick={onClaim} className="text-xl">
          {t(full ? POST.claim : POST.waitClaim)}
        </Button>
        <Prizes post={post} level={state.level} />
        <p className="text-soft">{t(post.text)}</p>
      </div>
    </section>
  )
}
