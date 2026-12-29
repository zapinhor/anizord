'use client'

import { useSearchParams } from 'next/navigation'
import { useCallback, useState, type FormEvent } from 'react'
import { lookClass } from '@/data/cosmetics'
import { FRIENDS, NOTICES } from '@/i18n/social'
import { NAV } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { Friend } from '@/net/types'
import { timeAgo } from '@/state/news'
import { act, refresh } from '@/state/session'
import { Badge, ErrorNote, Panel } from './bits'
import { Button } from './button'
import { Chat } from './chat'
import { PlayerName } from './player-name'
import { Screen } from './screen'
import { Skeleton } from './skeleton'
import { TextField } from './text-field'
import { useServerNow } from './time'
import { useAction } from './use-action'
import { useRemote } from './use-remote'

const loadFriends = () => rpc('get_friends', {})

function FriendRow({ friend, open, onOpen }: { friend: Friend; open: boolean; onOpen: () => void }) {
  const { t } = useLang()
  const ago = timeAgo(useServerNow() - friend.seenAt)
  const { last } = friend
  const line = last && (last.sticker ? `[${t(FRIENDS.sticker)}]` : last.body)
  return (
    <li>
      <button type="button" aria-pressed={open} onClick={onOpen} className={`flex min-h-16 w-full cursor-pointer items-center gap-3 rounded-xl border-3 bg-ink px-3 py-1.5 text-left ${open ? 'border-energy' : 'border-night'}`}>
        <span className="min-w-0 flex-1 leading-tight">
          <span className={`text-lg font-bold ${lookClass(friend.look, 'nome')}`}>{friend.name}</span>
          <span className="line-clamp-1 text-soft">{line ? (last.mine ? t(FRIENDS.you, { text: line }) : line) : t(FRIENDS.noMessages)}</span>
        </span>
        <span className="text-sm text-soft">{t(ago.text, { count: ago.count })}</span>
        <Badge count={friend.unread} text={NOTICES.socialWaiting} />
      </button>
    </li>
  )
}

function Friends() {
  const { t } = useLang()
  const wanted = useSearchParams().get('com')
  const { data, error: loadError, reload } = useRemote(loadFriends, true)
  const { run, busy, error } = useAction()
  const [name, setName] = useState('')
  const [note, setNote] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(wanted)
  const chat = data?.friends.find((friend) => friend.name === open)
  const change = (action: () => Promise<unknown>, done?: () => void) =>
    void run(async () => {
      setNote(null)
      await act(action)
      done?.()
      await reload()
    })
  const ask = (event: FormEvent) => {
    event.preventDefault()
    const who = name.trim()
    change(
      () => rpc('ask_friend', { p_name: who }),
      () => {
        setName('')
        setNote(t(FRIENDS.asked, { name: who }))
      },
    )
  }
  const sync = useCallback(() => {
    void reload()
    void refresh().catch(() => undefined)
  }, [reload])
  if (!data) return loadError ? <ErrorNote error={loadError} /> : <Skeleton count={4} className="h-16" grid="grid gap-3" />
  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
      <div className={`flex flex-col gap-4 ${chat ? 'hidden lg:flex' : ''}`}>
        <form onSubmit={ask} className="panel flex flex-wrap items-end gap-3 p-4">
          <TextField label={t(FRIENDS.add)} value={name} onChange={setName} minLength={3} maxLength={16} autoComplete="off" required className="min-w-40 flex-1" />
          <Button type="submit" disabled={busy}>
            {t(FRIENDS.ask)}
          </Button>
          {note && (
            <p role="status" className="w-full font-bold text-energy">
              {note}
            </p>
          )}
        </form>
        <ErrorNote error={error ?? loadError} />
        {data.incoming.length > 0 && (
          <Panel title={t(FRIENDS.incoming)}>
            <ul className="mt-2 flex flex-col gap-3">
              {data.incoming.map((who) => (
                <li key={who} className="flex flex-wrap items-center gap-2">
                  <PlayerName name={who} className="flex-1 text-lg" />
                  <Button tone="energy" disabled={busy} onClick={() => change(() => rpc('answer_friend', { p_name: who, p_accept: true }))}>
                    {t(FRIENDS.accept)}
                  </Button>
                  <Button tone="plain" disabled={busy} onClick={() => change(() => rpc('answer_friend', { p_name: who, p_accept: false }))}>
                    {t(FRIENDS.decline)}
                  </Button>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        <Panel title={t(FRIENDS.list)} className="flex flex-col gap-3">
          {data.friends.length === 0 ? (
            <p className="text-soft">{t(FRIENDS.empty)}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {data.friends.map((friend) => (
                <FriendRow key={friend.name} friend={friend} open={friend.name === open} onOpen={() => setOpen(friend.name)} />
              ))}
            </ul>
          )}
        </Panel>
        {data.outgoing.length > 0 && (
          <Panel title={t(FRIENDS.outgoing)}>
            <ul className="mt-2 flex flex-col gap-2">
              {data.outgoing.map((who) => (
                <li key={who} className="flex items-center gap-2">
                  <PlayerName name={who} className="flex-1" />
                  <Button tone="plain" disabled={busy} onClick={() => change(() => rpc('drop_friend', { p_name: who }))}>
                    {t(FRIENDS.withdraw)}
                  </Button>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        {data.blocked.length > 0 && (
          <Panel title={t(FRIENDS.blocked)}>
            <ul className="mt-2 flex flex-col gap-2">
              {data.blocked.map((who) => (
                <li key={who} className="flex items-center gap-2">
                  <span className="flex-1 font-bold">{who}</span>
                  <Button tone="plain" disabled={busy} onClick={() => change(() => rpc('block_player', { p_name: who, p_on: false }))}>
                    {t(FRIENDS.unblock)}
                  </Button>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
      {chat ? <Chat key={chat.name} friend={chat} onBack={() => setOpen(null)} onChange={sync} /> : <p className="panel hidden p-10 text-center text-lg text-soft lg:block">{t(FRIENDS.pick)}</p>}
    </div>
  )
}

export function FriendsScreen() {
  const { t } = useLang()
  return (
    <Screen title={t(NAV.friends)} account>
      {() => <Friends />}
    </Screen>
  )
}
