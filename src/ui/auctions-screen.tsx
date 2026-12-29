'use client'

import { useState } from 'react'
import { RULES } from '@/data/economy'
import { COLLECTION } from '@/i18n/collection'
import { AUCTIONS } from '@/i18n/market'
import { PACKS } from '@/i18n/packs'
import { NAV, UI } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { Auction, GameState, Item } from '@/net/types'
import { minimumBid } from '@/state/bids'
import { nameOf } from '@/state/items'
import { act } from '@/state/session'
import { AuctionForm } from './auction-form'
import { CoinIcon, ErrorNote } from './bits'
import { Button } from './button'
import { ConfirmButton } from './confirm-button'
import { ItemFace } from './item-card'
import { Screen } from './screen'
import { Select, Tabs } from './tabs'
import { TextField } from './text-field'
import { duration, useServerNow } from './time'
import { useAction } from './use-action'
import { useRemote } from './use-remote'

type View = 'abertos' | 'meus' | 'vender'

interface AuctionCardProps {
  readonly auction: Auction
  readonly coins: number
  readonly busy: boolean
  readonly onBid: (amount: number) => void
  readonly onCancel: () => void
}

function AuctionCard({ auction, coins, busy, onBid, onCancel }: AuctionCardProps) {
  const { t, lang } = useLang()
  const now = useServerNow()
  const minimum = minimumBid(auction)
  const [typed, setTyped] = useState<string | null>(null)
  const amount = Number(typed ?? minimum)
  const left = auction.endsAt - now
  const valid = Number.isInteger(amount) && amount >= minimum && amount <= RULES.auctionMaxPrice
  return (
    <li className="panel flex flex-col gap-3 p-3">
      <div className="grid grid-cols-[9rem_minmax(0,1fr)] gap-3">
        <ItemFace item={auction.item} />
        <div className="flex flex-col gap-1">
          <h2 className="text-lg leading-tight font-bold">{t(nameOf(auction.item))}</h2>
          <p className="text-soft">{auction.mine ? t(AUCTIONS.yours) : t(AUCTIONS.seller, { name: auction.seller })}</p>
          <p className="mt-auto">{t(auction.price === null ? AUCTIONS.start : AUCTIONS.current)}</p>
          <p className="flex items-center gap-1.5 font-display text-3xl text-gold tabular-nums">
            <CoinIcon className="size-6" />
            {(auction.price ?? auction.startPrice).toLocaleString(lang === 'pt' ? 'pt-BR' : 'en')}
          </p>
          {auction.leading && <p className="font-bold text-energy">{t(AUCTIONS.leading)}</p>}
          <p className="tabular-nums">{left > 0 ? t(AUCTIONS.ends, { time: duration(left) }) : t(AUCTIONS.over)}</p>
        </div>
      </div>
      {auction.mine
        ? auction.price === null && (
            <Button tone="plain" disabled={busy} onClick={onCancel}>
              {t(AUCTIONS.cancelAuction)}
            </Button>
          )
        : !auction.leading && (
            <div className="flex items-end gap-3">
              <TextField
                label={t(AUCTIONS.bidLabel, { min: minimum })}
                type="number"
                inputMode="numeric"
                min={minimum}
                step={1}
                value={typed ?? String(minimum)}
                onChange={setTyped}
                className="min-w-0 flex-1"
              />
              {amount > coins ? (
                <Button disabled>{t(AUCTIONS.short)}</Button>
              ) : (
                <ConfirmButton
                  tone="gold"
                  label={t(AUCTIONS.bid)}
                  sure={t(AUCTIONS.bidSure, { count: amount })}
                  disabled={busy || !valid || left <= 0}
                  onConfirm={() => {
                    setTyped(null)
                    onBid(amount)
                  }}
                />
              )}
            </div>
          )}
    </li>
  )
}

const loadMarket = () => rpc('get_market', {})

function Auctions({ game }: { game: GameState }) {
  const { t } = useLang()
  const [view, setView] = useState<View>('abertos')
  const [kind, setKind] = useState<Item['kind'] | 'todos'>('todos')
  const [note, setNote] = useState<string | null>(null)
  const { data, error: loadError, reload } = useRemote(loadMarket)
  const { run, busy, error } = useAction()

  const change = (action: () => Promise<unknown>) =>
    void run(async () => {
      setNote(null)
      try {
        await act(action)
      } finally {
        await reload()
      }
    })
  const shown = data?.auctions.filter(({ mine, leading, item }) => (view === 'meus' ? mine || leading : kind === 'todos' || item.kind === kind)) ?? []

  return (
    <div className="flex flex-col gap-4">
      <Tabs
        label={t(NAV.auctions)}
        value={view}
        onChange={(next) => {
          setView(next)
          setNote(null)
        }}
        options={[
          { id: 'abertos', label: t(AUCTIONS.browse) },
          { id: 'meus', label: t(AUCTIONS.mine) },
          { id: 'vender', label: t(AUCTIONS.sell) },
        ]}
      />
      {note && (
        <p role="status" className="text-lg font-bold text-energy">
          {note}
        </p>
      )}
      <ErrorNote error={error ?? loadError} />
      {view === 'vender' ? (
        <AuctionForm
          items={game.items}
          onCreated={() => {
            setView('meus')
            setNote(t(AUCTIONS.created))
            void reload()
          }}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            {view === 'abertos' && (
              <Select
                label={t(COLLECTION.filter)}
                value={kind}
                onChange={setKind}
                options={[
                  { id: 'todos', label: t(COLLECTION.all) },
                  { id: 'piloto', label: t(COLLECTION.pilots) },
                  { id: 'peca', label: t(COLLECTION.parts) },
                  { id: 'coringa', label: t(PACKS.joker) },
                ]}
              />
            )}
            <Button tone="plain" disabled={busy} onClick={() => void run(reload)}>
              {t(AUCTIONS.reload)}
            </Button>
          </div>
          <p className="text-soft">{t(AUCTIONS.bidNote)}</p>
          {!data ? (
            !loadError && <p className="py-10 text-center text-soft">{t(UI.loading)}</p>
          ) : shown.length === 0 ? (
            <p className="py-10 text-center text-lg text-soft">{t(view === 'meus' ? AUCTIONS.emptyMine : AUCTIONS.empty)}</p>
          ) : (
            <ul className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
              {shown.map((auction) => (
                <AuctionCard
                  key={auction.id}
                  auction={auction}
                  coins={game.player.coins}
                  busy={busy}
                  onBid={(amount) => change(() => rpc('place_bid', { p_auction: auction.id, p_amount: amount }))}
                  onCancel={() => change(() => rpc('cancel_auction', { p_auction: auction.id }))}
                />
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}

export function AuctionsScreen() {
  const { t } = useLang()
  return (
    <Screen title={t(NAV.auctions)} account>
      {({ game }) => <Auctions game={game} />}
    </Screen>
  )
}
