'use client'

import { useState } from 'react'
import { COLLECTION } from '@/i18n/collection'
import { AUCTIONS } from '@/i18n/market'
import { PACKS } from '@/i18n/packs'
import { NAV } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { WEAPON } from '@/i18n/weapons'
import { rpc } from '@/net/rpc'
import type { Bidding, GameState, Item } from '@/net/types'
import { act } from '@/state/session'
import { AuctionCard } from './auction-card'
import { AuctionForm } from './auction-form'
import { ErrorNote } from './bits'
import { Button } from './button'
import { Ledger } from './ledger'
import { Screen } from './screen'
import { Skeleton } from './skeleton'
import { Select, Tabs } from './tabs'
import { useAction } from './use-action'
import { useRemote } from './use-remote'

type View = 'abertos' | 'meus' | 'vender' | 'extrato'

const loadMarket = () => rpc('get_market', {})

function Auctions({ game }: { game: GameState }) {
  const { t } = useLang()
  const [view, setView] = useState<View>('abertos')
  const [kind, setKind] = useState<Item['kind'] | 'todos'>('todos')
  const [note, setNote] = useState<string | null>(null)
  const { data, error: loadError, reload } = useRemote(loadMarket)
  const { run, busy, error } = useAction()

  const change = <T,>(action: () => Promise<T>, done?: (result: T) => void) =>
    void run(async () => {
      setNote(null)
      try {
        const result = await act(action)
        done?.(result)
      } finally {
        await reload()
      }
    })
  const tell = ({ leading, price }: Bidding) => setNote(t(leading ? AUCTIONS.nowLeading : AUCTIONS.nowCovered, { price }))
  const shown = data?.auctions.filter(({ mine, joined, item }) => (view === 'meus' ? mine || joined : kind === 'todos' || item.kind === kind)) ?? []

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
          { id: 'extrato', label: t(AUCTIONS.ledger) },
        ]}
      />
      {note && (
        <p role="status" className="text-lg font-bold text-energy">
          {note}
        </p>
      )}
      <ErrorNote error={error ?? loadError} />
      {view === 'extrato' ? (
        <Ledger />
      ) : view === 'vender' ? (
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
                  { id: 'arma', label: t(WEAPON.title) },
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
            !loadError && <Skeleton className="h-72" />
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
                  onBid={(amount) => change(() => rpc('place_bid', { p_auction: auction.id, p_amount: amount }), tell)}
                  onAuto={(max) => change(() => rpc('set_auto_bid', { p_auction: auction.id, p_max: max }), max === null ? () => setNote(t(AUCTIONS.autoStopped)) : tell)}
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
