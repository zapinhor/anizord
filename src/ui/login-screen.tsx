'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { ACCOUNT } from '@/i18n/account'
import { LanguageSwitch } from '@/i18n/language-switch'
import { ERRORS, UI } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { ONLINE } from '@/net/request'
import { wholeSet } from '@/render/svg'
import { login, loginWithGoogle, playAsGuest, useSession } from '@/state/session'
import { ErrorNote } from './bits'
import { Button, LinkButton } from './button'
import { RobotArt } from './robot-art'
import { TextField } from './text-field'
import { useAction } from './use-action'

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? ''

export function LoginScreen() {
  const { t } = useLang()
  const router = useRouter()
  const { phase, game } = useSession()
  const { run, busy, error } = useAction()
  const [create, setCreate] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [visible, setVisible] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (await run(() => login(email.trim(), password, create))) router.push('/')
  }
  const title = t(create ? ACCOUNT.signUp : ACCOUNT.signIn)

  return (
    <div className="panel mx-auto grid max-w-4xl overflow-hidden md:grid-cols-2">
      <div className="halftone flex items-center justify-center">
        <RobotArt sets={wholeSet('perfurador')} label="" className="w-60 md:w-full" />
      </div>
      <div className="flex flex-col gap-4 p-5 md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-4xl leading-tight">{title}</h1>
          <LanguageSwitch />
        </div>
        {phase === 'carregando' ? (
          <p role="status" className="py-10 text-center text-soft">
            {t(UI.loading)}
          </p>
        ) : phase === 'conta' || phase === 'sem-nome' ? (
          <>
            {game && <p className="text-lg">{t(ACCOUNT.already, { name: game.player.name })}</p>}
            <LinkButton href="/">{t(ACCOUNT.goHome)}</LinkButton>
          </>
        ) : (
          <>
            {ONLINE ? (
              <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-4">
                <TextField label={t(ACCOUNT.email)} type="email" value={email} onChange={setEmail} autoComplete="email" required />
                <div>
                  <TextField
                    label={t(ACCOUNT.password)}
                    type={visible ? 'text' : 'password'}
                    value={password}
                    onChange={setPassword}
                    minLength={8}
                    maxLength={128}
                    autoComplete={create ? 'new-password' : 'current-password'}
                    hint={create ? t(ACCOUNT.passwordHint) : undefined}
                    required
                  />
                  <label className="mt-1 flex min-h-11 cursor-pointer items-center gap-2">
                    <input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} className="size-5 accent-gold" />
                    {t(ACCOUNT.showPassword)}
                  </label>
                </div>
                <ErrorNote error={error} />
                <Button type="submit" tone="gold" disabled={busy}>
                  {title}
                </Button>
                <Button tone="cream" disabled={busy} onClick={() => void run(() => loginWithGoogle(`${window.location.origin}${BASE_PATH}/`))}>
                  {t(ACCOUNT.google)}
                </Button>
                {create && <p className="text-soft">{t(ACCOUNT.emailNote)}</p>}
                <button
                  type="button"
                  onClick={() => setCreate((value) => !value)}
                  className="min-h-11 cursor-pointer self-start text-lg font-bold text-gold underline underline-offset-4"
                >
                  {t(create ? ACCOUNT.toSignIn : ACCOUNT.toSignUp)}
                </button>
              </form>
            ) : (
              <ErrorNote error={ERRORS['contas-desligadas'] ?? null} />
            )}
            <div className="flex flex-col gap-2 border-t-2 border-night pt-4">
              <Button
                tone="plain"
                onClick={() => {
                  playAsGuest()
                  router.push('/')
                }}
              >
                {t(ACCOUNT.guest)}
              </Button>
              <p className="text-soft">{t(ACCOUNT.guestNote)}</p>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
