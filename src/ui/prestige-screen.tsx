'use client'

import { useState } from 'react'
import { play } from '@/audio/engine'
import { clang, merge, purchase } from '@/audio/sounds'
import { RULES } from '@/data/economy'
import { OPPONENTS } from '@/data/opponents'
import { PERK_IDS, PERKS, type PerkId } from '@/data/prestige'
import { setsOf } from '@/render/battle/rig'
import { NAV } from '@/i18n/ui'
import { PRESTIGE } from '@/i18n/upgrades'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { GameState } from '@/net/types'
import { buildOf } from '@/state/robot-items'
import { act } from '@/state/session'
import { Coins, ErrorNote, Panel, Steps } from './bits'
import { Button, LinkButton } from './button'
import { ConfirmButton } from './confirm-button'
import { RobotArt } from './robot-art'
import { Screen } from './screen'
import { useAction } from './use-action'

function PerkCard({ id, level, points, busy, onAdd }: { id: PerkId; level: number; points: number; busy: boolean; onAdd: () => void }) {
  const { t } = useLang()
  const { label, text, step } = PERKS[id]
  const full = level >= RULES.perkMax
  return (
    <li className="panel flex flex-col gap-2 p-4">
      <h3 className="text-xl leading-tight font-bold">{t(label)}</h3>
      <p className="flex-1 text-soft">
        {t(text)}. {t(PRESTIGE.each, { percent: step })}
      </p>
      <Steps done={level} total={RULES.perkMax} />
      <div className="flex min-h-12 flex-wrap items-center justify-between gap-2">
        <span className={`font-bold tabular-nums ${level > 0 ? 'text-energy' : 'text-soft'}`}>{t(PRESTIGE.now, { percent: level * step })}</span>
        <Button tone={full ? 'plain' : 'gold'} disabled={busy || full || points < 1} aria-label={`${t(full ? PRESTIGE.full : PRESTIGE.add)}: ${t(label)}`} onClick={onAdd}>
          {t(full ? PRESTIGE.full : PRESTIGE.add)}
        </Button>
      </div>
    </li>
  )
}

function Prestige({ game }: { game: GameState }) {
  const { t } = useLang()
  const { run, busy, error } = useAction()
  const [note, setNote] = useState<string | null>(null)
  const { level, points, perks } = game.prestige
  const beaten = OPPONENTS.filter(({ stage }) => game.campaign.includes(stage)).length
  const ready = beaten === OPPONENTS.length
  const top = level >= RULES.maxPrestige
  const build = buildOf(game)
  const spent = PERK_IDS.some((id) => (perks[id] ?? 0) > 0)

  const restart = () =>
    void run(async () => {
      const result = await act(() => rpc('start_prestige', {}))
      play(merge)
      setNote(t(PRESTIGE.reached, { level: result.level }))
    })
  const add = (id: PerkId) =>
    void run(async () => {
      await act(() => rpc('add_perk', { p_perk: id }))
      play(clang)
    })
  const reset = () =>
    void run(async () => {
      await act(() => rpc('reset_perks', {}))
      play(purchase)
    })

  return (
    <div className="flex flex-col gap-5">
      <ErrorNote error={error} />
      <p role="status" className={note ? 'prize-pop w-fit rounded-xl border-3 border-night bg-energy px-4 py-1 text-lg font-bold text-ink' : 'hidden'}>
        {note}
      </p>
      <div className="grid items-stretch gap-4 lg:grid-cols-2">
        <section className="halftone flex flex-col items-center justify-center rounded-2xl border-3 border-night p-4 text-ink">
          <h2 className="-rotate-2 rounded-xl border-4 border-night bg-gold px-5 py-1 font-display text-4xl">{t(PRESTIGE.level, { level })}</h2>
          {build && <RobotArt sets={setsOf(build.parts)} weapons={build.weapons} label={game.robot.name} className="w-full max-w-xs" />}
        </section>
        <Panel className="flex flex-col gap-3">
          <p className="text-lg">{t(PRESTIGE.intro, { points: RULES.prestigePoints })}</p>
          <p className="text-soft">{t(PRESTIGE.keeps)}</p>
          <p className="font-bold">{t(PRESTIGE.progress, { count: beaten, total: OPPONENTS.length })}</p>
          <Steps done={beaten} total={OPPONENTS.length} className="bg-energy" />
          <p>
            {t(PRESTIGE.rivals, { percent: level * RULES.prestigeRival })}
            {!top && <span className="block text-soft">{t(PRESTIGE.rivalsNext, { percent: (level + 1) * RULES.prestigeRival })}</span>}
          </p>
          <div className="mt-auto flex flex-wrap items-center gap-3">
            {top ? (
              <p className="font-bold text-gold">{t(PRESTIGE.top)}</p>
            ) : ready ? (
              <ConfirmButton tone="gold" disabled={busy} label={t(PRESTIGE.start)} sure={t(PRESTIGE.sure)} onConfirm={restart} />
            ) : (
              <p className="text-soft">{t(PRESTIGE.missing)}</p>
            )}
            {!ready && <LinkButton href="/lutar/">{t(PRESTIGE.campaign)}</LinkButton>}
          </div>
        </Panel>
      </div>
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 className="font-display text-3xl">{t(PRESTIGE.tree)}</h2>
          <p className={`text-lg font-bold ${points > 0 ? 'text-gold' : 'text-soft'}`}>{t(PRESTIGE.points, { count: points })}</p>
        </div>
        {level === 0 && <p className="text-soft">{t(PRESTIGE.noPoints, { points: RULES.prestigePoints })}</p>}
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PERK_IDS.map((id) => (
            <PerkCard key={id} id={id} level={perks[id] ?? 0} points={points} busy={busy} onAdd={() => add(id)} />
          ))}
        </ul>
        {spent && (
          <div className="flex flex-wrap items-center gap-3">
            <ConfirmButton tone="plain" disabled={busy || game.player.coins < RULES.perkResetPrice} label={t(PRESTIGE.reset)} sure={t(PRESTIGE.resetSure)} onConfirm={reset} />
            <Coins amount={RULES.perkResetPrice} />
          </div>
        )}
      </section>
    </div>
  )
}

export function PrestigeScreen() {
  const { t } = useLang()
  return (
    <Screen title={t(NAV.prestige)} account>
      {({ game }) => <Prestige game={game} />}
    </Screen>
  )
}
