'use client'

import { useState } from 'react'
import { play } from '@/audio/engine'
import { latch } from '@/audio/rewards'
import { RULES } from '@/data/economy'
import { ROMAN } from '@/data/levels'
import { POSTS, type Post } from '@/data/posts'
import { HOME } from '@/i18n/account'
import { POST } from '@/i18n/places'
import { NAV } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { GameState, Item, PostState } from '@/net/types'
import { crewOf, endOf, isFull } from '@/state/posts'
import { act } from '@/state/session'
import { ErrorNote } from './bits'
import { LinkButton } from './button'
import { ItemFace } from './item-card'
import { PackArt } from './pack-art'
import { PostBoard, prizeName } from './post-board'
import { PostPicker } from './post-picker'
import { PostScene } from './post-scene'
import { RewardScene } from './reward-scene'
import { Screen } from './screen'
import { lookOf } from './shop-offers'
import { duration, useServerNow } from './time'
import { useAction } from './use-action'

interface Claimed {
  readonly post: Post
  readonly level: number
  readonly crew: readonly Item[]
  readonly count: number
  readonly items: readonly Item[]
}

/** A equipe entra na esfera, que estoura no prêmio. */
function ClaimScene({ claimed: { post, level, crew, count, items }, onClose }: { claimed: Claimed; onClose: () => void }) {
  const { t } = useLang()
  const { prize } = post
  const pack = prize.kind === 'coringa' || prize.kind === 'brilhante' ? null : prize
  const got = t(POST.got, { count, name: t(prizeName(post)) })
  return (
    <RewardScene
      title={t(POST.doneTitle)}
      note={t(POST.doneNote, { name: t(post.name), level: ROMAN[level - 1] ?? level, hours: RULES.postRestHours })}
      color="#FF93D2"
      size={{ width: 'min(20vw, 8rem, 18vh)', step: 'min(22vw, 9.5rem, 20vh)' }}
      fuel={crew.map((item) => (
        <ItemFace key={item.id} item={{ ...item, busy: null }} />
      ))}
      actions={
        pack && (
          <LinkButton href="/loja/" tone="gold">
            {t(POST.shop)}
          </LinkButton>
        )
      }
      onClose={onClose}
    >
      <div role="img" aria-label={got} className="flex flex-wrap items-center justify-center gap-5">
        {pack
          ? Array.from({ length: count }, (_, index) => (
              <span key={index} className="reward-arrive w-28 sm:w-40 short:w-20" style={{ animationDelay: `${index * 130}ms` }}>
                <PackArt look={lookOf(pack)} />
              </span>
            ))
          : items.map((item, index) => (
              <span key={item.id} className="reward-coin w-36 sm:w-52 short:w-24" style={{ animationDelay: `${index * 160}ms` }}>
                <ItemFace item={item} />
              </span>
            ))}
      </div>
    </RewardScene>
  )
}

function PostTab({ post, state, active, onClick }: { post: Post; state: PostState; active: boolean; onClick: () => void }) {
  const { t } = useLang()
  const full = isFull(state)
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className={`relative block h-24 w-full cursor-pointer overflow-hidden rounded-xl border-3 border-night text-left ${active ? 'outline-4 outline-flame' : 'opacity-80 hover:opacity-100'}`}>
      <PostScene id={post.id} className="absolute inset-0 size-full" />
      <span className="absolute inset-x-0 bottom-0 flex flex-col gap-1 bg-ink/90 px-2 pt-1 pb-1.5">
        <span className="truncate leading-tight font-bold">{t(post.name)}</span>
        <span className="block h-2 overflow-hidden rounded-full bg-night">
          <span className={`block h-full origin-left ${full ? 'bg-gold' : 'bg-[#FF93D2]'}`} style={{ transform: `scaleX(${Math.min(1, state.points / state.goal)})` }} />
        </span>
      </span>
      {full && <span className="absolute top-1.5 right-1.5 rounded-lg border-2 border-ink bg-gold px-1.5 text-sm font-bold text-ink">{t(POST.full)}</span>}
    </button>
  )
}

function Posts({ game }: { game: GameState }) {
  const { t } = useLang()
  const now = useServerNow()
  const { run, busy, error } = useAction()
  const [chosen, setChosen] = useState<Post['id'] | null>(null)
  const [slot, setSlot] = useState<number | null>(null)
  const [claimed, setClaimed] = useState<Claimed | null>(null)
  const boards = POSTS.flatMap((post) => {
    const state = game.posts.find((entry) => entry.post === post.id)
    // Evento que acabou só continua na tela enquanto houver prêmio para pegar.
    const open = (endOf(post) ?? Infinity) > now || (state && isFull(state))
    return state && open ? [{ post, state }] : []
  })
  const current = boards.find(({ post }) => post.id === chosen) ?? boards.find(({ state }) => isFull(state)) ?? boards[0]
  if (!current) return null
  const { post, state } = current
  const crew = crewOf(post, state, game.items)
  const left = game.nextCycleAt - now

  const set = (place: number, item: Item | null) =>
    run(async () => {
      await act(() => rpc('set_post', { p_post: post.id, p_slot: place, p_item: item?.id ?? null }))
      play(latch)
    })
  const claim = () =>
    void run(async () => {
      const { count, items } = await act(() => rpc('claim_post', { p_post: post.id }))
      setChosen(post.id)
      setClaimed({ post, level: state.level, crew: crew.flatMap((member) => member ?? []), count, items })
    })
  return (
    <div className="flex flex-col gap-4">
      <p>
        {t(POST.intro)} <span className="text-soft">{t(POST.busyNote)}</span> {left > 0 && <strong className="tabular-nums">{t(HOME.nextCycle, { time: duration(left) })}.</strong>}
      </p>
      <div role="group" aria-label={t(POST.choose)} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {boards.map((board) => (
          <PostTab key={board.post.id} {...board} active={board.post.id === post.id} onClick={() => setChosen(board.post.id)} />
        ))}
      </div>
      <ErrorNote error={error} />
      <PostBoard
        key={post.id}
        post={post}
        state={state}
        crew={crew}
        nextCycleAt={game.nextCycleAt}
        busy={busy}
        onPlace={(place) => {
          setChosen(post.id)
          setSlot(place)
        }}
        onLeave={(place) => void set(place, null)}
        onClaim={claim}
      />
      {slot !== null && <PostPicker game={game} post={post} state={state} crew={crew} slot={slot} busy={busy} onPick={(item) => void set(slot, item).then((done) => done && setSlot(null))} onClose={() => setSlot(null)} />}
      {claimed && <ClaimScene claimed={claimed} onClose={() => setClaimed(null)} />}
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
