'use client'

import Link from 'next/link'
import { useState, type FormEvent, type ReactNode } from 'react'
import { wholeSet } from '@/render/svg'
import { ACCOUNT } from '@/i18n/account'
import { NOTICES } from '@/i18n/social'
import { UI } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import type { GameState } from '@/net/types'
import { boot, playAsGuest, startGame, useSession } from '@/state/session'
import { Badge, Coins, ErrorNote } from './bits'
import { Button, LinkButton } from './button'
import { NavIcon } from './icons'
import { TextField } from './text-field'
import { RobotArt } from './robot-art'
import { errorText, useAction } from './use-action'

export interface Playing {
  readonly game: GameState
  readonly guest: boolean
}

function Notice({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="panel mx-auto mt-6 max-w-xl overflow-hidden">
      <div className="halftone flex justify-center">
        <RobotArt sets={wholeSet('perfurador')} label="" className="w-56" />
      </div>
      <div className="flex flex-col gap-3 p-5">
        <h2 className="font-display text-3xl leading-tight">{title}</h2>
        <p>{text}</p>
        {children}
      </div>
    </div>
  )
}

function NameForm() {
  const { t } = useLang()
  const { run, busy, error } = useAction()
  const [name, setName] = useState('')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    void run(() => startGame(name.trim()))
  }
  return (
    <Notice title={t(ACCOUNT.chooseName)} text={t(ACCOUNT.nameRule)}>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <TextField label={t(ACCOUNT.name)} value={name} onChange={setName} pattern="[A-Za-z0-9_]{3,16}" maxLength={16} autoComplete="nickname" required />
        <ErrorNote error={error} />
        <Button type="submit" tone="gold" disabled={busy}>
          {t(ACCOUNT.start)}
        </Button>
      </form>
    </Notice>
  )
}

/** Cabeçalho da tela e porteiro: só mostra o conteúdo a quem pode jogar. */
export function Screen({ title, account = false, children }: { title: string; account?: boolean; children: (playing: Playing) => ReactNode }) {
  const { t } = useLang()
  const { phase, game, error } = useSession()
  let body: ReactNode
  if (phase === 'carregando') {
    body = (
      <p role="status" className="py-20 text-center text-xl font-semibold text-soft">
        {t(UI.loading)}
      </p>
    )
  } else if (phase === 'erro') {
    body = (
      <Notice title={t(ACCOUNT.offlineTitle)} text={t(errorText(error ?? ''))}>
        <Button onClick={() => void boot()}>{t(UI.tryAgain)}</Button>
        <Button tone="plain" onClick={playAsGuest}>
          {t(ACCOUNT.guest)}
        </Button>
      </Notice>
    )
  } else if (phase === 'sem-nome') {
    body = <NameForm />
  } else if (!game || (account && phase === 'convidado')) {
    body = (
      <Notice title={t(game ? ACCOUNT.needAccount : ACCOUNT.needLogin)} text={t(game ? ACCOUNT.needAccountText : ACCOUNT.needLoginText)}>
        <LinkButton href="/entrar/" tone="gold">
          {t(ACCOUNT.signIn)}
        </LinkButton>
        {!game && !account && (
          <Button tone="plain" onClick={playAsGuest}>
            {t(ACCOUNT.guest)}
          </Button>
        )}
      </Notice>
    )
  } else {
    body = children({ game, guest: phase === 'convidado' })
  }
  return (
    <>
      <header className="mb-4 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h1 className="font-display text-3xl leading-tight sm:text-4xl">{title}</h1>
        {phase === 'conta' && game && (
          <div className="flex items-center gap-3 text-lg font-semibold">
            <span className="tabular-nums">{t(UI.trophies, { count: game.player.trophies })}</span>
            <Coins amount={game.player.coins} />
            <Link href="/avisos/" aria-label={t(NOTICES.title)} className="relative flex size-11 items-center justify-center rounded-xl bg-night text-cream hover:text-gold">
              <NavIcon id="sino" />
              <Badge count={game.notices} text={NOTICES.waiting} className="absolute -top-1.5 -right-1.5" />
            </Link>
          </div>
        )}
        {phase === 'convidado' && <span className="rounded-full bg-panel px-3 py-1 font-bold text-soft">{t(ACCOUNT.guestBadge)}</span>}
      </header>
      {body}
    </>
  )
}
