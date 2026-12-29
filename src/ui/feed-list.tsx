'use client'

import type { FeedEntry } from '@/net/types'
import { useLang } from '@/i18n/use-lang'
import { newsLine, openedIn, timeAgo } from '@/state/news'
import { ItemFace } from './item-card'
import { PackArt } from './pack-art'
import { profileHref } from './player-name'
import { lookOf } from './shop-offers'
import { useServerNow } from './time'
import Link from 'next/link'

function Row({ entry }: { entry: FeedEntry }) {
  const { t } = useLang()
  const now = useServerNow()
  const line = newsLine(entry)
  if (!line) return null
  const ago = timeAgo(now - entry.at)
  const { packs, cards } = openedIn(entry)
  return (
    <li className="flex flex-col gap-2 border-b-2 border-night py-3 last:border-0">
      <p className="flex flex-wrap items-baseline justify-between gap-x-4">
        <Link href={profileHref(entry.player)} className="font-semibold underline-offset-4 hover:underline">
          {t(line.text, { ...line.values, item: line.item ? t(line.item) : '' })}
        </Link>
        <span className="text-sm text-soft">{t(ago.text, { count: ago.count })}</span>
      </p>
      {cards.length > 0 && (
        <div className="flex items-end gap-3 overflow-x-auto p-1.5">
          {packs.slice(0, 1).map((ref) => (
            <span key={ref.pack} className="w-14 shrink-0 sm:w-18">
              <PackArt look={lookOf(ref)} />
            </span>
          ))}
          <ul className="flex gap-2.5">
            {cards.map((card, index) => (
              <li key={`${card.ref}-${index}`} className="w-14 shrink-0 sm:w-18">
                <ItemFace item={card} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </li>
  )
}

/** Mural: quem abriu o quê, lendários, especiais, leilões e trocas. */
export function FeedList({ entries, limit = entries.length }: { entries: readonly FeedEntry[]; limit?: number }) {
  return (
    <ul>
      {entries
        .filter((entry) => newsLine(entry))
        .slice(0, limit)
        .map((entry, index) => (
          <Row key={`${entry.at}-${index}`} entry={entry} />
        ))}
    </ul>
  )
}
