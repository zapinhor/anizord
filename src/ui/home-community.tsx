'use client'

import Link from 'next/link'
import { PILOTS } from '@/data/pilots'
import { PART_REFS } from '@/data/sets'
import type { GameText } from '@/data/text'
import { UPDATES } from '@/data/updates'
import { HOME } from '@/i18n/account'
import { AUCTIONS } from '@/i18n/market'
import { PROFILE } from '@/i18n/social'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { Auction, GameState } from '@/net/types'
import { nameOf } from '@/state/items'
import { stockTotal } from '@/state/stock'
import { Coins, Panel } from './bits'
import { FeedList } from './feed-list'
import { ItemFace } from './item-card'
import { Skeleton } from './skeleton'
import { duration, useServerNow } from './time'
import { useRemote } from './use-remote'

const loadFeed = () => rpc('get_feed', {})
const loadMarket = () => rpc('get_market', {})

function Numbers({ game }: { game: GameState }) {
  const { t, lang } = useLang()
  const cards = new Set(game.items.filter(({ kind }) => kind !== 'coringa').map(({ kind, ref }) => `${kind}:${ref}`)).size
  const format = (value: number) => value.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en')
  const [latest] = UPDATES
  const numbers: readonly { text: GameText; value: string; href?: string }[] = [
    { text: HOME.packs, value: format(stockTotal(game.packs)), href: '/loja/' },
    { text: PROFILE.income, value: format(game.player.income) },
    { text: PROFILE.cards, value: `${cards}/${PILOTS.length + PART_REFS.length}` },
    { text: PROFILE.trophies, value: format(game.player.trophies) },
  ]
  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <dl aria-label={t(HOME.numbers)} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {numbers.map(({ text, value, href }) => (
          <div key={text.pt} className="panel relative flex flex-col-reverse justify-end p-3">
            <dt className="text-soft">
              {href ? (
                <Link href={href} className="font-bold text-gold underline underline-offset-4 after:absolute after:inset-0">
                  {t(text)}
                </Link>
              ) : (
                t(text)
              )}
            </dt>
            <dd className="font-display text-3xl leading-tight tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {latest && (
        <Link href="/atualizacoes/" className="panel flex flex-col justify-center p-3 hover:text-gold">
          <span className="text-soft">{t(HOME.notes)}</span>
          <strong className="line-clamp-2 text-lg leading-tight">{t(latest.title)}</strong>
        </Link>
      )}
    </div>
  )
}

function Ending({ auction }: { auction: Auction }) {
  const { t } = useLang()
  const left = auction.endsAt - useServerNow()
  return (
    <li>
      <Link href="/leiloes/" className="flex min-h-14 items-center gap-3 py-2 hover:text-gold">
        <span className="w-12 shrink-0">
          <ItemFace item={auction.item} />
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="line-clamp-2 font-bold">{t(nameOf(auction.item))}</span>
          <span className={`text-sm tabular-nums ${left < 300 ? 'text-alert' : 'text-soft'}`}>{left > 0 ? duration(left) : t(AUCTIONS.over)}</span>
        </span>
        <Coins amount={auction.price ?? auction.startPrice} />
      </Link>
    </li>
  )
}

/** Parte de baixo do início: números, mural e leilões que estão acabando. */
export function HomeCommunity({ game }: { game: GameState }) {
  const { t } = useLang()
  const feed = useRemote(loadFeed)
  const market = useRemote(loadMarket)
  // Sem resposta, o bloco some: o resto do início funciona sem ele.
  return (
    <div className="mt-4 flex flex-col gap-4">
      <Numbers game={game} />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_21rem]">
        {feed.data ? (
          feed.data.length > 0 && (
            <Panel title={t(HOME.feed)}>
              <FeedList entries={feed.data} limit={6} />
              <Link href="/ranking/?aba=novidades" className="inline-flex min-h-11 items-center font-bold text-gold underline underline-offset-4">
                {t(HOME.feedMore)}
              </Link>
            </Panel>
          )
        ) : (
          !feed.error && <Skeleton count={1} className="h-80" grid="" />
        )}
        {market.data ? (
          market.data.auctions.length > 0 && (
            <Panel title={t(HOME.ending)}>
              <ul>
                {market.data.auctions.slice(0, 5).map((auction) => (
                  <Ending key={auction.id} auction={auction} />
                ))}
              </ul>
            </Panel>
          )
        ) : (
          !market.error && <Skeleton count={1} className="h-60" grid="" />
        )}
      </div>
    </div>
  )
}
