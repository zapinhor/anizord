'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useState } from 'react'
import type { StickerId } from '@/data/stickers'
import type { GameText } from '@/data/text'
import { TRADES } from '@/i18n/market'
import { RANKING } from '@/i18n/ranking'
import { NAV } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { quietRpc, rpc } from '@/net/rpc'
import type { Item, Offer } from '@/net/types'
import { incomeSum, nameOf } from '@/state/items'
import { act } from '@/state/session'
import { ErrorNote } from './bits'
import { Button } from './button'
import { ConfirmButton } from './confirm-button'
import { ItemFace } from './item-card'
import { openingOf, type Opening } from './opening'
import { OpeningScene } from './opening-scene'
import { profileHref } from './player-name'
import { Screen } from './screen'
import { Skeleton } from './skeleton'
import { Sticked, StickerPicker } from './sticker'
import { Tabs } from './tabs'
import { duration, useServerNow } from './time'
import { TradeForm } from './trade-form'
import { useAction } from './use-action'
import { useRemote } from './use-remote'

type View = 'recebidas' | 'enviadas' | 'nova'

const STATUS: Readonly<Record<Offer['status'], GameText>> = { aberta: TRADES.open, aceita: TRADES.accepted, recusada: TRADES.declined, cancelada: TRADES.cancelled, vencida: TRADES.expired, respondida: TRADES.answered }

function Side({ title, items }: { title: string; items: readonly Item[] }) {
  const { t } = useLang()
  return (
    <div className="flex-1">
      <h3 className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 text-lg font-bold">
        {title} <span className="text-base font-semibold text-gold">{t(TRADES.perCycle, { count: incomeSum(items) })}</span>
      </h3>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {items.map((item) => (
          <li key={item.id}>
            <ItemFace item={{ ...item, busy: null }} />
          </li>
        ))}
      </ul>
    </div>
  )
}

interface OfferCardProps {
  readonly offer: Offer
  readonly busy: boolean
  readonly onAnswer: (accept: boolean, sticker: StickerId | null) => void
  readonly onCounter: () => void
  readonly onCancel: () => void
  readonly onWatch: () => void
}

function OfferCard({ offer, busy, onAnswer, onCounter, onCancel, onWatch }: OfferCardProps) {
  const { t } = useLang()
  const left = offer.expiresAt - useServerNow()
  const open = offer.status === 'aberta'
  const [reply, setReply] = useState<StickerId | null>(null)
  return (
    <li className="panel flex flex-col gap-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-2xl">
          <Link href={profileHref(offer.other)} className="underline-offset-4 hover:underline">
            {t(offer.mine ? TRADES.to : TRADES.from, { name: offer.other })}
          </Link>
        </h2>
        <span className={`rounded-full px-3 py-0.5 font-bold ${open ? 'bg-gold text-ink' : 'bg-night text-soft'}`}>{t(STATUS[offer.status])}</span>
      </div>
      <div className="flex flex-col gap-4 md:flex-row">
        <Side title={t(TRADES.give)} items={offer.give} />
        <Side title={t(TRADES.get)} items={offer.get} />
      </div>
      <p className="flex flex-wrap gap-x-4 font-semibold">
        {offer.counter && <span className="text-energy">{t(TRADES.counter)}</span>}
        {open && <span className="text-soft tabular-nums">{t(TRADES.expires, { time: duration(left) })}</span>}
      </p>
      {(offer.sticker ?? offer.reply) && (
        <div className="flex flex-wrap gap-4">
          <Sticked id={offer.sticker} className="w-28" />
          {offer.reply && (
            <div>
              <p className="text-sm text-soft">{t(TRADES.replied, { name: offer.mine ? offer.other : t(RANKING.you) })}</p>
              <Sticked id={offer.reply} className="w-28" />
            </div>
          )}
        </div>
      )}
      {open && !offer.mine && <StickerPicker value={reply} disabled={busy} onPick={setReply} />}
      {open && !offer.valid && <p className="font-semibold text-alert">{t(TRADES.invalid)}</p>}
      {open && (
        <div className="flex flex-wrap gap-3">
          {offer.mine ? (
            <Button tone="plain" disabled={busy} onClick={onCancel}>
              {t(TRADES.cancelOffer)}
            </Button>
          ) : (
            <>
              <ConfirmButton tone="energy" label={t(busy ? TRADES.trading : TRADES.accept)} sure={t(TRADES.acceptSure)} disabled={busy || !offer.valid} onConfirm={() => onAnswer(true, reply)} />
              <Button tone="cream" disabled={busy} onClick={onCounter}>
                {t(TRADES.makeCounter)}
              </Button>
              <Button tone="plain" disabled={busy} onClick={() => onAnswer(false, reply)}>
                {t(TRADES.decline)}
              </Button>
            </>
          )}
        </div>
      )}
      {offer.status === 'aceita' && (
        <Button tone="cream" onClick={onWatch} className="self-start">
          {t(TRADES.watch)}
        </Button>
      )}
    </li>
  )
}

interface TradeSceneProps {
  readonly offer: Offer
  readonly opening: Opening
  readonly onClose: () => void
}

/** A troca já feita, em cena: as cartas dos dois se cruzam e as recebidas ficam na mesa. */
function TradeScene({ offer: { give, get, other }, opening, onClose }: TradeSceneProps) {
  const { t } = useLang()
  const swap = { give, get, giveLabel: t(TRADES.give), getLabel: t(TRADES.theyGive, { name: other }) }
  return (
    <OpeningScene
      title={t(TRADES.with, { name: other })}
      note={t(TRADES.gave, { name: other, items: give.map((item) => t(nameOf(item))).join(', ') })}
      wrapped={{ swap }}
      opening={opening}
      onClose={onClose}
    />
  )
}

const loadOffers = () => quietRpc('get_offers', {})

function Trades({ items }: { items: readonly Item[] }) {
  const { t } = useLang()
  const partner = useSearchParams().get('com') ?? ''
  const [view, setView] = useState<View>(partner ? 'nova' : 'recebidas')
  const [counter, setCounter] = useState<Offer | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [scene, setScene] = useState<{ offer: Offer; opening: Opening } | null>(null)
  const { data, error: loadError, reload } = useRemote(loadOffers, true)
  const { run, busy, error } = useAction()

  const change = (action: () => Promise<unknown>, done?: () => void) =>
    void run(async () => {
      setNote(null)
      try {
        await act(action)
        done?.()
      } finally {
        await reload()
      }
    })
  const answer = (offer: Offer, accept: boolean, sticker: StickerId | null) => {
    const before = items
    change(
      () => rpc('answer_offer', { p_offer: offer.id, p_accept: accept, p_sticker: sticker }),
      () => {
        if (!accept) return
        setNote(t(TRADES.done))
        setScene({ offer, opening: openingOf(offer.get, before) })
      },
    )
  }
  const counted = (label: string, mine: boolean) => {
    const open = data?.filter((offer) => offer.mine === mine && offer.status === 'aberta').length ?? 0
    return open > 0 ? `${label} (${open})` : label
  }
  const offers = data?.filter(({ mine }) => mine === (view === 'enviadas')) ?? []

  return (
    <div className="flex flex-col gap-4">
      <Tabs
        label={t(NAV.trades)}
        value={view}
        onChange={(next) => {
          setView(next)
          setCounter(null)
          setNote(null)
        }}
        options={[
          { id: 'recebidas', label: counted(t(TRADES.received), false) },
          { id: 'enviadas', label: counted(t(TRADES.sent), true) },
          { id: 'nova', label: t(TRADES.create) },
        ]}
      />
      {note && (
        <p role="status" className="text-lg font-bold text-energy">
          {note}
        </p>
      )}
      <ErrorNote error={error ?? loadError} />
      {view === 'nova' ? (
        <TradeForm
          key={counter?.id ?? 'nova'}
          items={items}
          partner={counter?.other ?? partner}
          counter={counter}
          onSent={(name) => {
            setView('enviadas')
            setCounter(null)
            setNote(t(TRADES.sentNote, { name }))
            void reload()
          }}
        />
      ) : !data ? (
        !loadError && <Skeleton count={2} className="h-80" grid="grid gap-4" />
      ) : offers.length === 0 ? (
        <p className="py-10 text-center text-lg text-soft">{t(view === 'recebidas' ? TRADES.noReceived : TRADES.noSent)}</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {offers.map((offer) => (
            <OfferCard
              key={offer.id}
              offer={offer}
              busy={busy}
              onAnswer={(accept, sticker) => answer(offer, accept, sticker)}
              onCounter={() => {
                setCounter(offer)
                setView('nova')
                setNote(null)
              }}
              onCancel={() => change(() => rpc('cancel_offer', { p_offer: offer.id }))}
              onWatch={() => setScene({ offer, opening: { items: offer.get } })}
            />
          ))}
        </ul>
      )}
      {scene && <TradeScene offer={scene.offer} opening={scene.opening} onClose={() => setScene(null)} />}
    </div>
  )
}

export function TradesScreen() {
  const { t } = useLang()
  return (
    <Screen title={t(NAV.trades)} account>
      {({ game }) => <Trades items={game.items} />}
    </Screen>
  )
}
