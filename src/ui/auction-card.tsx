'use client'

import { useState } from 'react'
import { RULES } from '@/data/economy'
import { AUCTIONS } from '@/i18n/market'
import { useLang } from '@/i18n/use-lang'
import type { Auction } from '@/net/types'
import { minimumBid, readyBids } from '@/state/bids'
import { nameOf } from '@/state/items'
import { timeAgo } from '@/state/news'
import { CoinIcon } from './bits'
import { Button } from './button'
import { ConfirmButton } from './confirm-button'
import { ItemFace } from './item-card'
import { PlayerName } from './player-name'
import { TextField } from './text-field'
import { duration, useServerNow } from './time'

interface AuctionCardProps {
  readonly auction: Auction
  readonly coins: number
  readonly busy: boolean
  readonly onBid: (amount: number) => void
  /** Teto do automático, ou null para desligar. */
  readonly onAuto: (max: number | null) => void
  readonly onCancel: () => void
}

function LastBids({ auction }: { auction: Auction }) {
  const { t, lang } = useLang()
  const now = useServerNow()
  if (auction.bidCount === 0) return <p className="text-soft">{t(AUCTIONS.noBids)}</p>
  return (
    <div>
      <p className="font-semibold">{t(AUCTIONS.lastBids, { count: auction.bidCount })}</p>
      <ul>
        {auction.bids.map(({ name, amount, auto, at }, index) => {
          const ago = timeAgo(now - at)
          return (
            <li key={`${amount}-${name}`} className={`flex items-baseline gap-2 ${index === 0 ? '' : 'text-soft'}`}>
              <PlayerName name={name} className="min-w-0 truncate" />
              {auto && <span className="rounded bg-night px-1.5 text-sm font-semibold text-energy">{t(AUCTIONS.autoTag)}</span>}
              <span className="ml-auto text-sm whitespace-nowrap">{t(ago.text, { count: ago.count })}</span>
              <span className="font-bold tabular-nums">{amount.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en')}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function OwnBid({ auction, coins, busy, onBid, onAuto }: Omit<AuctionCardProps, 'onCancel'>) {
  const { t } = useLang()
  const minimum = minimumBid(auction)
  const [typed, setTyped] = useState<string | null>(null)
  const [limit, setLimit] = useState<string | null>(null)
  const amount = Number(typed ?? minimum)
  const max = Number(limit ?? Math.min(RULES.auctionMaxPrice, minimum * 2))
  const fits = (value: number) => Number.isInteger(value) && value >= minimum && value <= RULES.auctionMaxPrice
  return (
    <div className="flex flex-col gap-3 pt-3">
      {!auction.leading && (
        <div className="flex items-end gap-3">
          <TextField label={t(AUCTIONS.bidLabel, { min: minimum })} type="number" inputMode="numeric" min={minimum} step={1} value={typed ?? String(minimum)} onChange={setTyped} className="min-w-0 flex-1" />
          {amount > coins ? (
            <Button disabled>{t(AUCTIONS.short)}</Button>
          ) : (
            <ConfirmButton tone="gold" label={t(AUCTIONS.bid)} sure={t(AUCTIONS.bidSure, { count: amount })} disabled={busy || !fits(amount)} onConfirm={() => onBid(amount)} />
          )}
        </div>
      )}
      <div className="flex flex-col gap-2 rounded-xl bg-ink p-3">
        <p className="font-bold">{auction.auto === null ? t(AUCTIONS.auto) : t(AUCTIONS.autoNow, { max: auction.auto })}</p>
        {auction.auto === null ? (
          <>
            <p className="text-soft">{t(AUCTIONS.autoText)}</p>
            <div className="flex items-end gap-3">
              <TextField label={t(AUCTIONS.autoMax, { min: minimum })} type="number" inputMode="numeric" min={minimum} step={1} value={limit ?? String(max)} onChange={setLimit} className="min-w-0 flex-1" />
              <Button tone="energy" disabled={busy || !fits(max)} onClick={() => onAuto(max)}>
                {t(AUCTIONS.autoOn)}
              </Button>
            </div>
          </>
        ) : (
          <Button tone="plain" disabled={busy} onClick={() => onAuto(null)} className="self-start">
            {t(AUCTIONS.autoOff)}
          </Button>
        )}
      </div>
    </div>
  )
}

export function AuctionCard(props: AuctionCardProps) {
  const { auction, coins, busy, onBid, onCancel } = props
  const { t, lang } = useLang()
  const left = auction.endsAt - useServerNow()
  const covered = auction.joined && !auction.leading
  return (
    <li className={`panel flex flex-col gap-3 p-3 ${auction.leading ? 'outline-3 outline-energy' : covered ? 'outline-3 outline-alert' : ''}`}>
      <div className="grid grid-cols-[9rem_minmax(0,1fr)] gap-3">
        <ItemFace item={auction.item} />
        <div className="flex flex-col gap-1">
          <h2 className="text-lg leading-tight font-bold">{t(nameOf(auction.item))}</h2>
          <p className="text-soft">{auction.mine ? t(AUCTIONS.yours) : t(AUCTIONS.seller, { name: auction.seller })}</p>
          {(auction.leading || covered) && <p className={`self-start rounded-full px-3 font-bold text-ink ${auction.leading ? 'bg-energy' : 'bg-alert'}`}>{t(auction.leading ? AUCTIONS.leading : AUCTIONS.outbid)}</p>}
          <p className="mt-auto">{t(auction.price === null ? AUCTIONS.start : AUCTIONS.current)}</p>
          <p className="flex items-center gap-1.5 font-display text-3xl text-gold tabular-nums">
            <CoinIcon className="size-6" />
            {(auction.price ?? auction.startPrice).toLocaleString(lang === 'pt' ? 'pt-BR' : 'en')}
          </p>
          <p className={`tabular-nums ${left > 0 && left < 300 ? 'font-bold text-alert' : ''}`}>{left > 0 ? t(AUCTIONS.ends, { time: duration(left) }) : t(AUCTIONS.over)}</p>
        </div>
      </div>
      <LastBids auction={auction} />
      {auction.mine
        ? auction.price === null && (
            <Button tone="plain" disabled={busy} onClick={onCancel}>
              {t(AUCTIONS.cancelAuction)}
            </Button>
          )
        : left > 0 && (
            <>
              {!auction.leading && (
                <div className="grid grid-cols-3 gap-2">
                  {readyBids(auction).map(({ size, amount }) => (
                    <div key={size} className="flex flex-col gap-0.5 text-center [&_button]:w-full [&_button]:px-1">
                      <span className="text-sm font-semibold text-soft">{t(AUCTIONS[size])}</span>
                      <ConfirmButton
                        tone={size === 'normal' ? 'gold' : 'cream'}
                        label={amount.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en')}
                        sure={t(AUCTIONS.bidSure, { count: amount })}
                        disabled={busy || amount > coins}
                        onConfirm={() => onBid(amount)}
                      />
                    </div>
                  ))}
                </div>
              )}
              <details>
                <summary className="min-h-11 cursor-pointer content-center font-bold text-energy">{auction.auto === null ? t(AUCTIONS.other) : t(AUCTIONS.autoNow, { max: auction.auto })}</summary>
                <OwnBid key={`${auction.price}-${auction.auto}`} {...props} />
              </details>
            </>
          )}
    </li>
  )
}
