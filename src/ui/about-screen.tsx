'use client'

import { GAME_NAME } from '@/config'
import { ABOUT } from '@/i18n/guide'
import { NAV } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { Panel } from './bits'
import { LinkButton } from './button'

export function AboutScreen() {
  const { t } = useLang()
  return (
    <div className="flex max-w-3xl flex-col gap-4">
      <h1 className="font-display text-3xl leading-tight sm:text-4xl">{t(NAV.about)}</h1>
      <Panel title={t(ABOUT.whatTitle)} className="flex flex-col gap-3">
        <p>{t(ABOUT.what, { game: GAME_NAME })}</p>
        <LinkButton href="/como-jogar/" tone="gold" className="self-start">
          {t(NAV.guide)}
        </LinkButton>
      </Panel>
      <Panel title={t(ABOUT.fanTitle)} className="flex flex-col gap-2">
        <p>{t(ABOUT.fan)}</p>
      </Panel>
      <Panel title={t(ABOUT.dataTitle)} className="flex flex-col gap-2">
        <p>{t(ABOUT.data)}</p>
        <a href="https://anilist.co" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center self-start font-bold text-gold underline underline-offset-4">
          {t(ABOUT.anilist)}
        </a>
      </Panel>
      <Panel title={t(ABOUT.artTitle)} className="flex flex-col gap-2">
        <p>{t(ABOUT.art)}</p>
      </Panel>
      <Panel title={t(ABOUT.accountTitle)} className="flex flex-col gap-2">
        <p>{t(ABOUT.account)}</p>
      </Panel>
    </div>
  )
}
