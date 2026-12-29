'use client'

import { useState, type CSSProperties } from 'react'
import { play } from '@/audio/engine'
import { coins as coinSound } from '@/audio/sounds'
import { CLASSES } from '@/data/classes'
import type { PackRef } from '@/data/packs'
import { POSTS, type Post } from '@/data/posts'
import type { GameText } from '@/data/text'
import { HOME } from '@/i18n/account'
import { PACKS } from '@/i18n/packs'
import { POST } from '@/i18n/places'
import { NAV } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { GameState, Item, PostState } from '@/net/types'
import { isFree, knownOf, stacksOf } from '@/state/items'
import { act } from '@/state/session'
import { packLabel } from '@/state/stock'
import { Dialog, ErrorNote } from './bits'
import { Button, LinkButton } from './button'
import { ClassIcon } from './class-icon'
import { ITEM_GRID, ItemCard, ItemFace } from './item-card'
import { PostScene } from './post-scene'
import { Screen } from './screen'
import { duration, useServerNow } from './time'
import { useAction } from './use-action'

const prizeName = ({ prize }: Post): GameText => (prize.kind === 'coringa' ? PACKS.joker : packLabel({ kind: prize.kind, pack: prize.ref } as PackRef))

interface PickerProps {
  readonly post: Post
  /** Lugar, de 1 a 4. */
  readonly slot: number
  readonly crew: readonly (Item | null)[]
  readonly items: readonly Item[]
  readonly busy: boolean
  readonly onPick: (item: Item | null) => void
  readonly onClose: () => void
}

function Picker({ post, slot, crew, items, busy, onPick, onClose }: PickerProps) {
  const { t } = useLang()
  const power = post.slots[slot - 1]
  const current = crew[slot - 1]
  const matches = (item: Item) => {
    const known = knownOf(item)
    return known?.kind === 'piloto' && known.pilot.classId === power
  }
  const free = items.filter((item) => item.kind === 'piloto' && isFree(item) && !crew.some((member, index) => member?.ref === item.ref && index !== slot - 1))
  const stacks = stacksOf(free).sort((a, b) => Number(matches(b.top)) - Number(matches(a.top)))
  return (
    <Dialog title={`${t(POST.slot, { number: slot, power: power ? t(CLASSES[power].label) : '' })} (${t(post.name)})`} onClose={onClose}>
      <div className="flex flex-col gap-4">
        {current && (
          <Button tone="plain" disabled={busy} onClick={() => onPick(null)} className="self-start">
            {t(POST.leave)}
          </Button>
        )}
        {stacks.length === 0 ? (
          <p className="py-4 text-soft">{t(POST.none)}</p>
        ) : (
          <ul className={ITEM_GRID}>
            {stacks.map((stack) => (
              <li key={stack.key}>
                <ItemCard item={stack.top} count={stack.items.length} note={matches(stack.top) ? t(POST.best) : undefined} disabled={busy} onClick={() => onPick(stack.top)} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  )
}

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

interface PostCardProps {
  readonly post: Post
  readonly state: PostState
  readonly items: readonly Item[]
  readonly busy: boolean
  readonly onSlot: (slot: number) => void
  readonly onClaim: () => void
}

function PostCard({ post, state, items, busy, onSlot, onClaim }: PostCardProps) {
  const { t } = useLang()
  const ready = Math.floor(state.points / post.goal)
  const share = Math.min(1, state.points / post.goal)
  return (
    <li className="panel overflow-hidden">
      <div className="relative">
        <PostScene id={post.id} className="absolute inset-0 size-full" />
        <div className="relative flex items-start justify-between gap-3 p-3">
          <h2 className="rounded-lg border-3 border-ink bg-cream px-2.5 font-display text-2xl leading-snug text-ink">{t(post.name)}</h2>
          <span className="rounded-lg border-3 border-ink bg-[#FF93D2] px-2 text-lg font-bold whitespace-nowrap text-ink">{t(POST.rate, { count: state.rate })}</span>
        </div>
        <ul className="relative grid grid-cols-4 gap-2.5 px-3 pt-10 pb-4 sm:gap-5 sm:px-8 sm:pt-16">
          {post.slots.map((power, index) => {
            const item = items.find(({ id }) => id === state.crew[index + 1])
            return (
              <li key={index} className="relative">
                <button type="button" disabled={busy} onClick={() => onSlot(index + 1)} aria-label={`${t(POST.slot, { number: index + 1, power: t(CLASSES[power].label) })}. ${t(POST.put)}`} className="block w-full cursor-pointer transition-transform hover:-translate-y-1">
                  {item ? (
                    <ItemFace item={{ ...item, busy: null }} />
                  ) : (
                    <span className="flex aspect-[2/3] flex-col items-center justify-center gap-1 rounded-xl border-3 border-dashed border-cream bg-night/75 text-center text-cream">
                      <ClassIcon id={power} className="size-7" />
                      <span className="hidden text-sm leading-tight font-bold min-[400px]:block">{t(CLASSES[power].label)}</span>
                    </span>
                  )}
                </button>
                {item && <Sparks seed={index} />}
              </li>
            )
          })}
        </ul>
      </div>
      <div className="flex flex-col gap-3 p-4">
        <div role="progressbar" aria-label={t(post.name)} aria-valuemin={0} aria-valuemax={post.goal} aria-valuenow={Math.min(post.goal, state.points)} className="h-5 overflow-hidden rounded-full border-3 border-night bg-night">
          <div className="h-full origin-left rounded-full bg-[#FF93D2] transition-transform duration-700" style={{ transform: `scaleX(${share})` }} />
        </div>
        <p className="flex flex-wrap justify-between gap-x-4">
          <strong className="tabular-nums">{t(POST.points, { count: state.points, goal: post.goal })}</strong>
          <span className="font-bold text-gold">{t(POST.prize, { name: t(prizeName(post)) })}</span>
        </p>
        <p className="text-soft">{t(post.text)}</p>
        <Button tone="gold" disabled={busy || ready === 0} onClick={onClaim}>
          {ready > 0 ? t(POST.claim, { count: ready }) : t(POST.filling, { count: post.goal - state.points })}
        </Button>
      </div>
    </li>
  )
}

function Posts({ game }: { game: GameState }) {
  const { t } = useLang()
  const left = game.nextCycleAt - useServerNow()
  const { run, busy, error } = useAction()
  const [picking, setPicking] = useState<{ post: Post; slot: number } | null>(null)
  const [note, setNote] = useState<{ text: string; shop: boolean } | null>(null)
  const boards = POSTS.flatMap((post) => {
    const state = game.posts.find((entry) => entry.post === post.id)
    return state ? [{ post, state }] : []
  })
  const crewOf = ({ post, state }: (typeof boards)[number]) => post.slots.map((_, index) => game.items.find(({ id }) => id === state.crew[index + 1]) ?? null)
  const open = picking && boards.find(({ post }) => post.id === picking.post.id)

  const claim = (post: Post) =>
    void run(async () => {
      setNote(null)
      const { count } = await act(() => rpc('claim_post', { p_post: post.id }))
      const shop = post.prize.kind !== 'coringa'
      setNote({ text: t(shop ? POST.claimedPack : POST.claimedJoker, { count, name: t(prizeName(post)) }), shop })
      play(coinSound)
    })
  const pick = (item: Item | null) => {
    if (!picking) return
    void run(() => act(() => rpc('set_post', { p_post: picking.post.id, p_slot: picking.slot, p_item: item?.id ?? null }))).then((done) => done && setPicking(null))
  }
  return (
    <div className="flex flex-col gap-4">
      <p>
        {t(POST.intro)} <span className="text-soft">{t(POST.busyNote)}</span> {left > 0 && <strong className="tabular-nums">{t(HOME.nextCycle, { time: duration(left) })}.</strong>}
      </p>
      {note && (
        <div role="status" className="flex flex-wrap items-center gap-3 text-lg font-bold text-energy">
          {note.text}
          {note.shop && (
            <LinkButton href="/loja/" tone="gold">
              {t(POST.shop)}
            </LinkButton>
          )}
        </div>
      )}
      <ErrorNote error={error} />
      <ul className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
        {boards.map(({ post, state }) => (
          <PostCard key={post.id} post={post} state={state} items={game.items} busy={busy} onSlot={(slot) => setPicking({ post, slot })} onClaim={() => claim(post)} />
        ))}
      </ul>
      {picking && open && <Picker post={picking.post} slot={picking.slot} crew={crewOf(open)} items={game.items} busy={busy} onPick={pick} onClose={() => setPicking(null)} />}
    </div>
  )
}

export function PostsScreen() {
  const { t } = useLang()
  return (
    <Screen title={t(NAV.posts)} account>
      {({ game }) => <Posts game={game} />}
    </Screen>
  )
}
