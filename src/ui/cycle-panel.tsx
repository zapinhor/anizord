'use client'

import { useState } from 'react'
import { CYCLE_PACK } from '@/data/packs'
import { RULES } from '@/data/economy'
import { HOME } from '@/i18n/account'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { GameState } from '@/net/types'
import { act, refresh } from '@/state/session'
import { CoinIcon, ErrorNote, Panel, Steps } from './bits'
import { Button, LinkButton } from './button'
import { cycleBoxLook, PackArt } from './pack-art'
import { CountUp, RewardScene } from './reward-scene'
import { duration, useServerNow } from './time'
import { useAction } from './use-action'

const PINK = '#FF93D2'

interface Claimed {
  readonly coins: number
  readonly boxes: number
}

/** Cada barra é um ciclo: elas enchem a esfera, que estoura em caixas e moedas. */
function CycleScene({ claimed: { coins, boxes }, onClose }: { claimed: Claimed; onClose: () => void }) {
  const { t } = useLang()
  const cycles = Math.max(1, boxes)
  return (
    <RewardScene
      title={t(HOME.collected, { count: cycles })}
      color={PINK}
      size={{ width: '1.75rem', step: '2.6rem' }}
      fuel={Array.from({ length: cycles }, (_, index) => (
        <span key={index} className="block h-20 rounded-lg border-3 border-ink short:h-12" style={{ background: PINK }} />
      ))}
      actions={
        boxes > 0 && (
          <LinkButton href="/loja/" tone="gold">
            {t(HOME.openBoxes)}
          </LinkButton>
        )
      }
      onClose={onClose}
    >
      <div className="flex flex-col items-center gap-6 short:flex-row">
        {boxes > 0 && (
          <div role="img" aria-label={t(HOME.plusBoxes, { count: boxes })} className="reward-arrive relative w-36 sm:w-44 short:w-24">
            <PackArt look={cycleBoxLook(CYCLE_PACK.label)} />
            <span className="absolute -top-3 -right-4 rounded-full border-3 border-ink bg-energy px-3 font-display text-3xl text-ink">+{boxes}</span>
          </div>
        )}
        {coins > 0 && (
          <p className="reward-arrive flex items-center gap-3 rounded-2xl border-3 border-ink bg-night px-5 py-2 font-display text-5xl text-gold sm:text-6xl short:text-4xl" style={{ animationDelay: '160ms' }}>
            <CoinIcon className="size-10 sm:size-12" />
            <span>
              +<CountUp value={coins} /> <span className="text-2xl">{t(HOME.plusCoins)}</span>
            </span>
          </p>
        )}
      </div>
    </RewardScene>
  )
}

export function CyclePanel({ game }: { game: GameState }) {
  const { t } = useLang()
  const { run, busy, error } = useAction()
  const [claimed, setClaimed] = useState<Claimed | null>(null)
  const left = game.nextCycleAt - useServerNow()
  const { pending, income, boxes } = game.player
  const claim = () => void run(async () => setClaimed(await act(() => rpc('claim_cycle', {}))))
  return (
    <Panel title={t(HOME.cycle)} className="flex flex-col gap-3">
      <p className="text-soft">{t(HOME.cycleText, { count: income })}</p>
      <div className="flex flex-col gap-1.5">
        <strong className="tabular-nums">{t(HOME.stored, { count: boxes, total: RULES.maxCycles })}</strong>
        <Steps done={boxes} total={RULES.maxCycles} className="bg-[#FF93D2]" />
      </div>
      <ErrorNote error={error} />
      {left > 0 ? (
        <Button tone="energy" disabled={busy || (pending <= 0 && boxes <= 0)} onClick={claim}>
          {t(pending > 0 || boxes > 0 ? HOME.collect : HOME.nothing)}
        </Button>
      ) : (
        <Button tone="energy" disabled={busy} onClick={() => void run(refresh)}>
          {t(HOME.newCycle)}
        </Button>
      )}
      <p>
        {t(HOME.nextCycle, { time: duration(left) })}. {t(HOME.cycleLimit, { count: RULES.maxCycles })}
      </p>
      {claimed && <CycleScene claimed={claimed} onClose={() => setClaimed(null)} />}
    </Panel>
  )
}
