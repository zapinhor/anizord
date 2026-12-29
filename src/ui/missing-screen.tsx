'use client'

import { MISSING, NAV } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { LinkButton } from './button'
import { PartArt } from './robot-art'

export function MissingScreen() {
  const { t } = useLang()
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-4 py-8 text-center">
      <div className="halftone flex w-full justify-center rounded-xl p-6">
        <PartArt set="socorro" slot="cabeca" className="w-40" />
      </div>
      <h1 className="font-display text-3xl leading-tight">{t(MISSING.title)}</h1>
      <p className="text-lg">{t(MISSING.text)}</p>
      <LinkButton href="/" tone="gold">
        {t(NAV.home)}
      </LinkButton>
    </div>
  )
}
