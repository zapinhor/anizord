'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { NOTICES } from '@/i18n/social'
import { useLang } from '@/i18n/use-lang'
import { quietRpc, rpc } from '@/net/rpc'
import { timeAgo } from '@/state/news'
import { noticeLine, type NoticeTopic } from '@/state/notices'
import { act } from '@/state/session'
import { ErrorNote } from './bits'
import { ItemFace } from './item-card'
import { Screen } from './screen'
import { Skeleton } from './skeleton'
import { Tabs } from './tabs'
import { useServerNow } from './time'
import { useRemote } from './use-remote'

const loadNotices = () => quietRpc('get_notices', {})
const TOPICS = ['all', 'leiloes', 'trocas', 'amigos', 'medalhas', 'comite'] as const

function Notices() {
  const { t } = useLang()
  const now = useServerNow()
  const [topic, setTopic] = useState<NoticeTopic | 'all'>('all')
  const [fresh, setFresh] = useState(false)
  const { data, error } = useRemote(loadNotices, true)
  // A lista aberta continua marcando os novos; no banco eles já viram lidos.
  const until = data?.find(({ read }) => !read)?.id
  useEffect(() => {
    if (until !== undefined) void act(() => rpc('read_notices', { p_until: until })).catch(() => undefined)
  }, [until])
  const shown = (data ?? []).flatMap((notice) => {
    const line = noticeLine(notice)
    return line && (topic === 'all' || line.topic === topic) && !(fresh && notice.read) ? [{ notice, line }] : []
  })
  return (
    <div className="flex flex-col gap-4">
      <Tabs label={t(NOTICES.kind)} value={topic} onChange={setTopic} options={TOPICS.map((id) => ({ id, label: t(NOTICES[id]) }))} />
      <label className="flex min-h-11 cursor-pointer items-center gap-3 self-start font-semibold">
        <input type="checkbox" checked={fresh} onChange={(event) => setFresh(event.target.checked)} className="size-6 accent-energy" />
        {t(NOTICES.unread)}
      </label>
      <ErrorNote error={error} />
      {!data ? (
        !error && <Skeleton count={5} className="h-16" grid="grid gap-3" />
      ) : shown.length === 0 ? (
        <p className="py-10 text-center text-lg text-soft">{t(NOTICES.empty)}</p>
      ) : (
        <ul className="panel px-3">
          {shown.map(({ notice, line }) => {
            const ago = timeAgo(now - notice.at)
            return (
              <li key={notice.id} className="border-b-2 border-night last:border-0">
                <Link href={line.href} className="flex min-h-14 items-center gap-3 py-2 hover:text-gold">
                  {line.card && (
                    <span className="w-11 shrink-0">
                      <ItemFace item={line.card} />
                    </span>
                  )}
                  <span className={`min-w-0 flex-1 leading-tight ${notice.read ? 'text-cream' : 'font-bold'}`}>
                    {t(line.text, { ...line.values, item: line.item ? t(line.item) : '' })}
                    <span className="block text-sm font-medium text-soft">{t(ago.text, { count: ago.count })}</span>
                  </span>
                  {!notice.read && <span className="rounded-full bg-energy px-2.5 text-sm font-bold text-ink">{t(NOTICES.fresh)}</span>}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      <p className="text-soft">{t(NOTICES.limit)}</p>
    </div>
  )
}

export function NoticesScreen() {
  const { t } = useLang()
  return (
    <Screen title={t(NOTICES.title)} account>
      {() => <Notices />}
    </Screen>
  )
}
