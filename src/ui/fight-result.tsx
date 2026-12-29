'use client'

import type { ReactNode } from 'react'
import { KITS } from '@/data/kits'
import { PILOT_BY_ID } from '@/data/pilots'
import { SLOT_LABELS } from '@/data/slots'
import type { BattleEvent } from '@/game/battle/events'
import { summarizeBattle } from '@/game/battle/summary'
import { RIVAL } from '@/i18n/arena'
import { FIGHT, REASONS } from '@/i18n/battle'
import { KIT_TEXT } from '@/i18n/upgrades'
import { useLang } from '@/i18n/use-lang'
import type { FightReward } from '@/net/types'
import { setsOf } from '@/render/battle/rig'
import { Coins, Panel } from './bits'
import { NavIcon } from './icons'
import { ItemFace } from './item-card'
import { KitArt } from './kit-art'
import { PilotPhoto } from './pilot-photo'
import { RobotArt } from './robot-art'
import { percentOf } from './fact'

interface FightResultProps {
  readonly events: readonly BattleEvent[]
  /** null: ainda registrando. undefined: esta luta não paga nada. */
  readonly reward: FightReward | null | undefined
  readonly note?: ReactNode
  readonly children: ReactNode
}

export function FightResult({ events, reward, note, children }: FightResultProps) {
  const { t, lang } = useLang()
  const summary = summarizeBattle(events)
  const start = events[0]
  if (start?.type !== 'start') return null
  const won = summary.winner === 'a'
  const { a, b } = start.robots
  const seconds = summary.seconds.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en', { maximumFractionDigits: 1 })
  const highlight = summary.sides[summary.winner].highlight
  const star = highlight && PILOT_BY_ID.get(highlight.pilotId)
  const rows = [
    [FIGHT.damage, summary.sides.a.totalDamage, summary.sides.b.totalDamage],
    [FIGHT.fusionDamage, summary.sides.a.damage.fusao, summary.sides.b.damage.fusao],
    [FIGHT.healed, summary.sides.a.healed, summary.sides.b.healed],
  ] as const
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <section className="halftone flex flex-col items-center rounded-2xl border-3 border-night p-4 text-ink">
        <h2 className={`-rotate-2 animate-pop rounded-xl border-4 border-night px-6 py-1 font-display text-5xl ${won ? 'bg-gold' : 'bg-white'}`}>{t(won ? FIGHT.won : FIGHT.lost)}</h2>
        <RobotArt sets={setsOf(won ? a.parts : b.parts)} weapons={won ? a.weapons : b.weapons} label={won ? a.name : b.name} className="w-64 sm:w-80" />
        <p className="text-center text-lg font-bold">{t(won ? FIGHT.wonText : FIGHT.lostText, { name: b.name })}</p>
      </section>
      <div className="flex flex-col gap-4">
        <Panel className="flex flex-col gap-3">
          <p className="text-lg font-bold">{t(REASONS[summary.reason], { seconds })}</p>
          <table className="w-full table-fixed text-left tabular-nums">
            <thead>
              <tr className="align-bottom">
                <td />
                <th scope="col" className="px-2 leading-tight break-words">{a.name}</th>
                <th scope="col" className="px-2 leading-tight break-words">{b.name}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, mine, theirs]) => (
                <tr key={label.pt} className="border-t-2 border-night">
                  <th scope="row" className="py-1.5 font-normal text-soft">{t(label)}</th>
                  <td className="px-2 text-lg font-bold">{mine}</td>
                  <td className="px-2 text-lg font-bold">{theirs}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {highlight && star && (
            <div className="flex items-center gap-3">
              <PilotPhoto pilot={star} className="h-20 w-15 shrink-0 rounded-lg" />
              <p>{t(FIGHT.highlight, { name: star.name, slot: t(SLOT_LABELS[highlight.slot]).toLowerCase(), percent: percentOf(highlight.share) })}</p>
            </div>
          )}
        </Panel>
        {note}
        {reward === null && <p role="status" className="text-soft">{t(FIGHT.saving)}</p>}
        {reward?.crown && (
          <p role="status" className="flex animate-pop items-center gap-3 rounded-xl border-3 border-night bg-gold p-3 text-lg font-bold text-ink">
            <NavIcon id="coroa" /> {t(RIVAL.crownWon)} {t(RIVAL.crownUse)}
          </p>
        )}
        {reward?.kit && (
          <p role="status" className="flex animate-pop items-center gap-3 rounded-xl border-3 border-night bg-gold p-3 text-lg font-bold text-ink">
            <KitArt kit={reward.kit} className="w-12 shrink-0" /> {t(KIT_TEXT.won, { name: t(KITS[reward.kit].label) })}
          </p>
        )}
        {reward && (reward.coins > 0 || reward.trophies !== 0 || reward.items.length > 0) && (
          <Panel title={reward.items.length > 0 ? t(FIGHT.newPilot) : undefined} className="flex flex-wrap items-center gap-3">
            {reward.items.map((item) => (
              <div key={item.id} className="w-36 animate-pop">
                <ItemFace item={item} />
              </div>
            ))}
            {reward.coins > 0 && (
              <p className="flex items-center gap-2 text-lg font-bold">
                {t(FIGHT.reward)} <Coins amount={reward.coins} />
              </p>
            )}
            {reward.trophies !== 0 && (
              <p className={`text-lg font-bold ${reward.trophies > 0 ? 'text-energy' : 'text-alert'}`}>{t(reward.trophies > 0 ? FIGHT.trophiesUp : FIGHT.trophiesDown, { count: reward.trophies })}</p>
            )}
          </Panel>
        )}
        <div className="flex flex-wrap gap-3">{children}</div>
      </div>
    </div>
  )
}
