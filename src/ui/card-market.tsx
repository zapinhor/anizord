'use client'

import Link from 'next/link'
import { useCallback, type ReactNode } from 'react'
import { CARD } from '@/i18n/systems'
import { UI } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { CardRef } from '@/net/types'
import { act, useSession } from '@/state/session'
import { ErrorNote } from './bits'
import { Button } from './button'
import { useAction } from './use-action'
import { useRemote } from './use-remote'

function People({ title, children, empty }: { title: string; children: ReactNode; empty: boolean }) {
  const { t } = useLang()
  return (
    <div className="min-w-0 flex-1">
      <h4 className="font-bold">{title}</h4>
      {empty ? <p className="text-soft">{t(CARD.nobody)}</p> : <ul className="flex flex-wrap gap-x-4">{children}</ul>}
    </div>
  )
}

function TradeLink({ name, label }: { name: string; label: string }) {
  return (
    <li>
      <Link href={`/trocas/?com=${encodeURIComponent(name)}`} className="inline-flex min-h-11 items-center font-bold text-gold underline underline-offset-4">
        {label}
      </Link>
    </li>
  )
}

/** Quem tem, quem quer e o botão de desejo. Só para quem tem conta. */
export function CardMarket({ card: { kind, ref } }: { card: CardRef }) {
  const { t } = useLang()
  const { game } = useSession()
  const load = useCallback(() => rpc('get_card', { p_kind: kind, p_ref: ref }), [kind, ref])
  const { data, error: loadError, reload } = useRemote(load)
  const { run, busy, error } = useAction()
  const wished = game?.wishes.some((wish) => wish.kind === kind && wish.ref === ref) ?? false
  const toggle = () =>
    void run(async () => {
      await act(() => rpc('set_wish', { p_kind: kind, p_ref: ref, p_on: !wished }))
      await reload()
    })
  return (
    <section className="flex flex-col gap-3 border-t-2 border-night pt-4">
      <h3 className="font-display text-2xl leading-tight">{t(CARD.community)}</h3>
      <ErrorNote error={error ?? loadError} />
      {data ? (
        <>
          <p>
            <strong>{t(CARD.counts, { have: data.have, want: data.want })}</strong>. <span className="text-soft">{t(CARD.wishRule)}</span>
          </p>
          <div className="flex flex-wrap gap-4">
            <People title={t(CARD.owners)} empty={data.owners.length === 0}>
              {data.owners.map(({ name, level }) => (
                <TradeLink key={name} name={name} label={t(CARD.ownerLevel, { name, level })} />
              ))}
            </People>
            <People title={t(CARD.wishers)} empty={data.wishers.length === 0}>
              {data.wishers.map((name) => (
                <TradeLink key={name} name={name} label={name} />
              ))}
            </People>
          </div>
        </>
      ) : (
        !loadError && <p className="text-soft">{t(UI.loading)}</p>
      )}
      <Button tone={wished ? 'plain' : 'gold'} disabled={busy} onClick={toggle} className="self-start">
        {t(wished ? CARD.unwish : CARD.wish)}
      </Button>
    </section>
  )
}
