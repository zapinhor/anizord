'use client'

import { useState } from 'react'
import { encodeChallenge } from '@/game/challenge'
import type { RobotBuild } from '@/game/robot'
import { FIGHT } from '@/i18n/battle'
import { useLang } from '@/i18n/use-lang'
import { Panel } from './bits'
import { Button } from './button'

export function ChallengeShare({ build }: { build: RobotBuild }) {
  const { t } = useLang()
  const [result, setResult] = useState<'copiado' | 'manual' | null>(null)
  const link = () => `${window.location.origin}${window.location.pathname}#r=${encodeChallenge(build)}`
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link())
      setResult('copiado')
    } catch {
      setResult('manual')
    }
  }
  return (
    <Panel title={t(FIGHT.share)} className="flex flex-col gap-3">
      <p className="text-soft">{t(FIGHT.shareText)}</p>
      <Button tone="cream" onClick={() => void copy()}>
        {t(FIGHT.copy)}
      </Button>
      {result === 'copiado' && (
        <p role="status" className="font-bold text-energy">
          {t(FIGHT.copied)}
        </p>
      )}
      {result === 'manual' && (
        <label className="flex flex-col gap-1">
          {t(FIGHT.copyByHand)}
          <input readOnly value={link()} onFocus={(event) => event.target.select()} className="min-h-11 rounded-lg border-3 border-night bg-ink px-3" />
        </label>
      )}
    </Panel>
  )
}
