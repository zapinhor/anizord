'use client'

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import type { StickerId } from '@/data/stickers'
import { FRIENDS } from '@/i18n/social'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { Friend } from '@/net/types'
import { timeAgo } from '@/state/news'
import { act } from '@/state/session'
import { ErrorNote } from './bits'
import { Button, LinkButton } from './button'
import { ConfirmButton } from './confirm-button'
import { PlayerName } from './player-name'
import { Skeleton } from './skeleton'
import { Sticked, StickerPicker } from './sticker'
import { TextField } from './text-field'
import { useServerNow } from './time'
import { useAction } from './use-action'
import { useRemote } from './use-remote'

const POLL_MS = 10_000

interface ChatProps {
  readonly friend: Friend
  readonly onBack: () => void
  /** Leu, mandou ou desfez algo: a lista de amigos precisa mudar. Precisa ser estável. */
  readonly onChange: () => void
}

/** Conversa aberta. Busca mensagens novas a cada 10 segundos enquanto a aba está à vista. */
export function Chat({ friend, onBack, onChange }: ChatProps) {
  const { t } = useLang()
  const now = useServerNow()
  const { name } = friend
  const load = useCallback(() => rpc('get_chat', { p_name: name }), [name])
  const { data, error: loadError, reload } = useRemote(load)
  const { run, busy, error } = useAction()
  const [body, setBody] = useState('')
  const [picking, setPicking] = useState(false)
  const list = useRef<HTMLUListElement>(null)
  const last = data?.at(-1)?.id
  const incoming = data?.at(-1)?.mine === false

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') void reload()
    }, POLL_MS)
    return () => clearInterval(timer)
  }, [reload])
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight
  }, [last])
  // Buscar a conversa já marca como lida: falta apagar os avisos na lista e no menu.
  useEffect(() => {
    if (last !== undefined && incoming) onChange()
  }, [last, incoming, onChange])

  const send = (text: string, sticker: StickerId | null) =>
    void run(async () => {
      await act(() => rpc('send_message', { p_name: name, p_body: text, p_sticker: sticker }), false)
      if (!sticker) setBody('')
      setPicking(false)
      await reload()
      onChange()
    })
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (body.trim()) send(body, null)
  }
  const leave = (action: () => Promise<unknown>) =>
    void run(async () => {
      await act(action)
      onBack()
      onChange()
    })

  return (
    <section aria-label={name} className="panel flex min-w-0 flex-col overflow-hidden">
      <header className="flex flex-wrap items-center gap-2 border-b-3 border-night p-3">
        <Button tone="plain" onClick={onBack} className="lg:hidden">
          {t(FRIENDS.back)}
        </Button>
        <h2 className="min-w-0 flex-1 text-xl">
          <PlayerName name={name} look={friend.look} />
        </h2>
        <LinkButton href={`/trocas/?com=${encodeURIComponent(name)}`} tone="gold">
          {t(FRIENDS.trade)}
        </LinkButton>
      </header>
      {data ? (
        <ul ref={list} aria-live="polite" className="flex h-[46dvh] flex-col gap-2 overflow-y-auto overscroll-contain bg-ink p-3 short:h-[60dvh]">
          {data.length === 0 && <li className="m-auto text-soft">{t(FRIENDS.noMessages)}</li>}
          {data.map((message) => {
            const ago = timeAgo(now - message.at)
            return (
              <li key={message.id} className={`max-w-[80%] ${message.mine ? 'self-end text-right' : 'self-start'}`}>
                {message.sticker ? (
                  <Sticked id={message.sticker} className="inline-block w-32" />
                ) : (
                  <p className={`inline-block rounded-2xl border-3 border-night px-3 py-1.5 text-left text-lg leading-snug wrap-anywhere ${message.mine ? 'rounded-br-sm bg-energy text-ink' : 'rounded-bl-sm bg-cream text-ink'}`}>{message.body}</p>
                )}
                <span className="block text-sm text-soft">{t(ago.text, { count: ago.count })}</span>
              </li>
            )
          })}
        </ul>
      ) : (
        !loadError && <Skeleton count={1} className="h-[46dvh]" grid="" />
      )}
      <div className="flex flex-col gap-2 border-t-3 border-night p-3">
        <ErrorNote error={error ?? loadError} />
        {picking && <StickerPicker disabled={busy} onPick={(sticker) => sticker && send('', sticker)} />}
        <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
          <TextField label={t(FRIENDS.write)} value={body} onChange={setBody} maxLength={300} autoComplete="off" className="min-w-40 flex-1" />
          <Button tone="cream" aria-expanded={picking} onClick={() => setPicking(!picking)}>
            {t(FRIENDS.stickers)}
          </Button>
          <Button type="submit" tone="energy" disabled={busy || !body.trim()}>
            {t(busy ? FRIENDS.sending : FRIENDS.send)}
          </Button>
        </form>
        <div className="flex flex-wrap gap-2 pt-2">
          <ConfirmButton tone="plain" label={t(FRIENDS.drop)} sure={t(FRIENDS.dropSure)} disabled={busy} onConfirm={() => leave(() => rpc('drop_friend', { p_name: name }))} />
          <ConfirmButton tone="plain" label={t(FRIENDS.block)} sure={t(FRIENDS.blockSure)} disabled={busy} onConfirm={() => leave(() => rpc('block_player', { p_name: name, p_on: true }))} />
        </div>
        <p className="text-sm text-soft">{t(FRIENDS.blockNote)}</p>
      </div>
    </section>
  )
}
