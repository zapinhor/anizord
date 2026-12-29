'use client'

import type { GameText } from '@/data/text'
import { AUCTIONS } from '@/i18n/market'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import { nameOf } from '@/state/items'
import { timeAgo } from '@/state/news'
import { CoinIcon, ErrorNote } from './bits'
import { ItemFace } from './item-card'
import { Skeleton } from './skeleton'
import { useServerNow } from './time'
import { useRemote } from './use-remote'

const loadLedger = () => rpc('get_ledger', {})

function Total({ title, count, label, coins, detail }: { title: GameText; count: number; label: GameText; coins: number; detail: string }) {
  const { t, lang } = useLang()
  return (
    <section className="panel flex flex-wrap items-end justify-between gap-x-4 p-4">
      <h2 className="font-display text-2xl">
        {t(title)} <span className="text-soft tabular-nums">({count})</span>
      </h2>
      <p className="text-right">
        <span className="text-soft">{t(label)} </span>
        <strong className="inline-flex items-center gap-1.5 font-display text-3xl text-gold tabular-nums">
          <CoinIcon className="size-6" />
          {coins.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en')}
        </strong>
        <span className="block text-soft">{detail}</span>
      </p>
    </section>
  )
}

/** Extrato de leilões: totais de sempre e as últimas compras e vendas. */
export function Ledger() {
  const { t, lang } = useLang()
  const now = useServerNow()
  const { data, error } = useRemote(loadLedger)
  if (!data) return error ? <ErrorNote error={error} /> : <Skeleton count={4} className="h-24" grid="grid gap-3" />
  const average = (total: number, count: number) => t(AUCTIONS.average, { count: count > 0 ? Math.round(total / count) : 0 })
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Total title={AUCTIONS.bought} count={data.bought} label={AUCTIONS.spent} coins={data.spent} detail={average(data.spent, data.bought)} />
        <Total title={AUCTIONS.sold} count={data.sold} label={AUCTIONS.earned} coins={data.earned} detail={`${average(data.earned, data.sold)}, ${t(AUCTIONS.fees, { count: data.fees })}`} />
      </div>
      {data.entries.length === 0 ? (
        <p className="py-10 text-center text-lg text-soft">{t(AUCTIONS.emptyLedger)}</p>
      ) : (
        <ul className="panel px-3">
          {data.entries.map((entry) => {
            const ago = timeAgo(now - entry.at)
            const net = entry.sold ? entry.price - entry.fee : entry.price
            return (
              <li key={entry.id} className="flex items-center gap-3 border-b-2 border-night py-3 last:border-0">
                <span className="w-14 shrink-0">
                  <ItemFace item={entry.item} />
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block text-lg font-bold">{t(nameOf(entry.item))}</span>
                  <span className="text-soft">
                    {t(entry.sold ? AUCTIONS.soldTo : AUCTIONS.boughtFrom, { name: entry.other })}, {t(ago.text, { count: ago.count })}
                  </span>
                </span>
                <span className={`text-lg font-bold tabular-nums ${entry.sold ? 'text-energy' : 'text-alert'}`}>
                  {entry.sold ? '+' : '−'}
                  {net.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en')}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
