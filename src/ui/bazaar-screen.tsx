'use client'

import { useState } from 'react'
import { play } from '@/audio/engine'
import { purchase } from '@/audio/sounds'
import { BAZAAR, MERCHANT } from '@/i18n/places'
import { NAV } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { Bazaar, GameState } from '@/net/types'
import { nameOf } from '@/state/items'
import { act } from '@/state/session'
import { ErrorNote } from './bits'
import { Button } from './button'
import { ConfirmButton } from './confirm-button'
import { ItemFace } from './item-card'
import { MERCHANT_SETS } from './merchant'
import { RobotArt } from './robot-art'
import { Screen } from './screen'
import { Skeleton } from './skeleton'
import { duration, useServerNow } from './time'
import { useAction } from './use-action'
import { useRemote } from './use-remote'

type Mood = keyof typeof MERCHANT
type Offer = Bazaar['offers'][number]

const loadBazaar = () => rpc('get_bazaar', {})

/** O dono da sucataria e o balão com a fala do momento. */
function Merchant({ mood, turn }: { mood: Mood; turn: number }) {
  const { t } = useLang()
  const lines = MERCHANT[mood]
  const line = lines[turn % lines.length] ?? lines[0]
  return (
    <section className="halftone flex items-center gap-4 overflow-hidden rounded-2xl border-3 border-night px-4 pt-3 text-ink sm:gap-8 sm:px-8">
      <RobotArt key={mood} sets={MERCHANT_SETS} label={t(BAZAAR.owner)} className="merchant-hop w-28 shrink-0 self-end sm:w-48" />
      <div className="min-w-0 flex-1 pb-4">
        <h2 className="font-display text-2xl leading-tight sm:text-3xl">{t(BAZAAR.owner)}</h2>
        <p key={`${mood}-${turn}`} role="status" className="relative mt-2 animate-pop rounded-2xl border-3 border-ink bg-white px-4 py-3 text-lg leading-snug font-bold sm:text-2xl">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="absolute top-1/2 -left-[21px] size-6 -translate-y-1/2" fill="#fff" stroke="#181324" strokeWidth="3">
            <path d="M24 3L4 13l20 8" />
          </svg>
          {t(line)}
        </p>
      </div>
    </section>
  )
}

function OfferCard({ offer, coins, busy, paying, onBuy }: { offer: Offer; coins: number; busy: boolean; paying: boolean; onBuy: () => void }) {
  const { t } = useLang()
  const short = offer.price - coins
  return (
    <li className="panel flex flex-col gap-3 p-4">
      <div className="mx-auto w-full max-w-44 perspective-[900px]">
        <div className={`relative transform-3d transition-transform duration-700 ${offer.sold ? 'rotate-y-180' : ''}`}>
          <div className="backface-hidden">
            <ItemFace item={offer.item} />
          </div>
          <div aria-hidden={!offer.sold} className="absolute inset-0 flex rotate-y-180 items-center justify-center rounded-xl border-4 border-ink bg-sand backface-hidden">
            <span className="-rotate-12 rounded-lg border-4 border-[#C2182B] px-3 font-display text-3xl text-[#C2182B] uppercase">{t(BAZAAR.sold)}</span>
          </div>
        </div>
      </div>
      <h3 className="text-center text-lg leading-tight font-bold">{t(nameOf(offer.item))}</h3>
      <div className="mt-auto flex flex-col">
        {offer.sold ? (
          <p className="flex min-h-12 items-center justify-center font-bold text-soft">{t(BAZAAR.sold)}</p>
        ) : short > 0 ? (
          <Button disabled>{t(BAZAAR.poor, { count: short })}</Button>
        ) : (
          <ConfirmButton tone="gold" label={paying ? t(BAZAAR.buying) : t(BAZAAR.buy, { count: offer.price })} sure={t(BAZAAR.buySure, { count: offer.price })} disabled={busy} onConfirm={onBuy} />
        )}
      </div>
    </li>
  )
}

function Bazaar({ game }: { game: GameState }) {
  const { t } = useLang()
  const now = useServerNow()
  const { data, error: loadError, reload } = useRemote(loadBazaar)
  const { run, busy, error } = useAction()
  const [bought, setBought] = useState(false)
  const [paying, setPaying] = useState<number | null>(null)
  const { coins } = game.player
  const left = data ? data.endsAt - now : 0
  const buy = (offer: Offer, cycle: number) => {
    setPaying(offer.slot)
    void run(async () => {
      try {
        await act(() => rpc('buy_bazaar', { p_cycle: cycle, p_slot: offer.slot }))
        setBought(true)
        play(purchase)
      } finally {
        await reload()
        setPaying(null)
      }
    })
  }
  const mood: Mood = data?.offers.every(({ sold }) => sold) ? 'soldout' : bought ? 'bought' : data?.offers.every(({ sold, price }) => sold || price > coins) ? 'poor' : 'hello'
  return (
    <div className="flex flex-col gap-4">
      <Merchant mood={mood} turn={data ? data.cycle + data.offers.filter(({ sold }) => sold).length : 0} />
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-3">
        <p className="text-soft">{t(BAZAAR.note)}</p>
        {data &&
          (left > 0 ? (
            <p className="text-lg font-bold text-gold tabular-nums">{t(BAZAAR.next, { time: duration(left) })}</p>
          ) : (
            <Button
              tone="energy"
              disabled={busy}
              onClick={() => {
                setBought(false)
                void run(reload)
              }}
            >
              {t(BAZAAR.arrived)}
            </Button>
          ))}
      </div>
      <ErrorNote error={error ?? loadError} />
      {data ? (
        <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {data.offers.map((offer) => (
            <OfferCard key={`${data.cycle}-${offer.slot}`} offer={offer} coins={coins} busy={busy || left <= 0} paying={paying === offer.slot} onBuy={() => buy(offer, data.cycle)} />
          ))}
        </ul>
      ) : (
        !loadError && <Skeleton count={4} className="h-80" grid="grid grid-cols-2 gap-4 lg:grid-cols-4" />
      )}
    </div>
  )
}

export function BazaarScreen() {
  const { t } = useLang()
  return (
    <Screen title={t(NAV.bazaar)} account>
      {({ game }) => <Bazaar game={game} />}
    </Screen>
  )
}
