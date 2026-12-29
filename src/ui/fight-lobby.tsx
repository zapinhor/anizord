'use client'

import { campaignCoins, RULES } from '@/data/economy'
import { KITS, stageKit } from '@/data/kits'
import { OPPONENTS } from '@/data/opponents'
import { opponentBuild } from '@/game/opponent-build'
import type { RobotBuild } from '@/game/robot'
import { CUP_TEXT, RIVAL } from '@/i18n/arena'
import { FIGHT } from '@/i18n/battle'
import { NAV } from '@/i18n/ui'
import { PRESTIGE } from '@/i18n/upgrades'
import { useLang } from '@/i18n/use-lang'
import type { GameState } from '@/net/types'
import { setsOf } from '@/render/battle/rig'
import { Panel } from './bits'
import { Button, LinkButton } from './button'
import { ChallengeShare } from './challenge-share'
import { KitArt } from './kit-art'
import { RankedPanel } from './ranked-panel'
import { RobotArt } from './robot-art'

interface FightLobbyProps {
  readonly game: GameState
  readonly guest: boolean
  readonly mine: RobotBuild
  readonly busy: boolean
  /** Fase da campanha, ou null para ranking e treino. */
  readonly onStart: (stage: number | null) => void
}

export function FightLobby({ game, guest, mine, busy, onStart }: FightLobbyProps) {
  const { t } = useLang()
  const { level } = game.prestige
  const complete = !guest && game.campaign.length >= OPPONENTS.length && level < RULES.maxPrestige
  const reached = Math.min(OPPONENTS.length, game.campaign.length + 1)
  return (
    <div className="flex flex-col gap-4">
      {guest ? (
        <div className="grid items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Panel className="flex flex-wrap items-center gap-3">
            <div className="halftone shrink-0 rounded-xl border-3 border-night">
              <RobotArt sets={setsOf(mine.parts)} weapons={mine.weapons} label="" className="w-28" />
            </div>
            <div className="flex min-w-0 flex-1 basis-36 flex-col gap-2">
              <p className="leading-tight">
                <span className="block text-soft">{t(FIGHT.yourMecha)}</span>
                <span className="text-xl font-bold break-words">{game.robot.name}</span>
              </p>
              <LinkButton href="/oficina/" tone="plain">
                {t(FIGHT.repair)}
              </LinkButton>
            </div>
          </Panel>
          <Panel title={t(FIGHT.practice)} className="flex flex-col gap-3">
            <p className="flex-1 text-soft">{t(FIGHT.practiceText)}</p>
            <Button tone="gold" disabled={busy} onClick={() => onStart(null)}>
              {t(FIGHT.start)}
            </Button>
          </Panel>
          <ChallengeShare build={mine} />
        </div>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <RankedPanel game={game} mine={mine} busy={busy} onStart={() => onStart(null)} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <Panel title={t(NAV.cup)} className="flex flex-col gap-3">
              <p className="flex-1 text-soft">{t(CUP_TEXT.runs, { count: game.cupRunsLeft, total: RULES.cupRunsPerDay })}</p>
              <LinkButton href="/campeonato/">{t(CUP_TEXT.back)}</LinkButton>
            </Panel>
            <Panel title={t(RIVAL.defense)} className="flex flex-col gap-2">
              <p className="text-soft">{t(RIVAL.defenseText, { coins: RULES.defenseCoins, limit: RULES.paidDefensesPerCycle })}</p>
              <p className="font-bold text-gold">{t(RIVAL.defended, game.defense)}</p>
            </Panel>
            <ChallengeShare build={mine} />
          </div>
        </div>
      )}
      <section>
        <h2 className="font-display text-3xl">{t(FIGHT.campaign)}</h2>
        <p className="mb-3 text-soft">{t(guest ? FIGHT.campaignTextGuest : FIGHT.campaignText)}</p>
        {(level > 0 || complete) && (
          <div className="mb-3 flex flex-wrap items-center gap-3">
            {level > 0 && <p className="font-bold text-gold">{t(PRESTIGE.level, { level })}. {t(PRESTIGE.rivals, { percent: level * RULES.prestigeRival })}</p>}
            {complete && (
              <LinkButton href="/prestigio/" tone="gold">
                {t(PRESTIGE.start)}
              </LinkButton>
            )}
          </div>
        )}
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {OPPONENTS.map((opponent) => {
            const { stage, name, taunt } = opponent
            const { parts, weapons } = opponentBuild(opponent)
            const open = stage <= reached
            const beaten = game.campaign.includes(stage)
            return (
              <li key={stage} className="panel flex flex-col overflow-hidden">
                <div className="halftone relative flex justify-center border-b-3 border-night">
                  <RobotArt sets={setsOf(parts)} weapons={weapons} label="" className={`w-44 -scale-x-100 ${open ? '' : 'opacity-35'}`} />
                  <span className="absolute top-2 left-2 rounded-lg bg-ink px-2 font-bold text-white">{t(FIGHT.stage, { stage })}</span>
                  {beaten && <span className="absolute top-2 right-2 rounded-lg border-2 border-night bg-energy px-2 font-bold text-ink">{t(FIGHT.beaten)}</span>}
                </div>
                <div className="flex flex-1 flex-col gap-2 p-3">
                  <h3 className="text-xl leading-tight font-bold">{t(name)}</h3>
                  <p className="flex-1 leading-snug text-soft">“{t(taunt)}”</p>
                  {!guest && !beaten && (
                    <p className="flex flex-wrap items-center gap-x-2 font-semibold text-gold">
                      {t(FIGHT.prize, { count: campaignCoins(stage) })}
                      <KitArt kit={stageKit(stage)} className="w-7" /> {t(KITS[stageKit(stage)].label)}
                    </p>
                  )}
                  <Button tone={beaten ? 'plain' : 'flame'} disabled={busy || !open} onClick={() => onStart(stage)}>
                    {open ? t(FIGHT.start) : t(FIGHT.locked, { stage: stage - 1 })}
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
