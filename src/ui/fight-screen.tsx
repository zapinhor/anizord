'use client'

import { useSyncExternalStore } from 'react'
import { OPPONENTS } from '@/data/opponents'
import { simulateBattle } from '@/game/battle/simulate'
import { summarizeBattle } from '@/game/battle/summary'
import { decodeChallenge } from '@/game/challenge'
import type { RobotBuild } from '@/game/robot'
import { FIGHT } from '@/i18n/battle'
import { useLang } from '@/i18n/use-lang'
import { setsOf } from '@/render/battle/rig'
import { buildOf } from '@/state/robot-items'
import { startFight } from '@/state/session'
import { BattleView } from './battle-view'
import { ErrorNote, Panel } from './bits'
import { Button, LinkButton } from './button'
import { FightLobby } from './fight-lobby'
import { FightResult } from './fight-result'
import { RobotArt } from './robot-art'
import { Screen, type Playing } from './screen'
import { errorText } from './use-action'
import { useFight } from './use-fight'

function subscribeHash(listener: () => void): () => void {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}

const challengeCode = () => new URLSearchParams(window.location.hash.slice(1)).get('r')

function randomSeed(): number {
  const value = new Uint32Array(1)
  crypto.getRandomValues(value)
  return (value[0] ?? 0) % 2 ** 31
}

function leaveChallenge(): void {
  window.history.replaceState(null, '', window.location.pathname)
  window.dispatchEvent(new HashChangeEvent('hashchange'))
}

function Challenge({ rival, busy, onAccept }: { rival: RobotBuild; busy: boolean; onAccept: () => void }) {
  const { t } = useLang()
  return (
    <div className="panel mx-auto max-w-xl overflow-hidden">
      <div className="halftone flex justify-center">
        <RobotArt sets={setsOf(rival.parts)} weapons={rival.weapons} label={rival.name} className="w-72 -scale-x-100" />
      </div>
      <div className="flex flex-col gap-3 p-5">
        <h2 className="font-display text-3xl leading-tight">{t(FIGHT.challengeTitle)}</h2>
        <p>{t(FIGHT.challengeText, { name: rival.name })}</p>
        <Button tone="gold" disabled={busy} onClick={onAccept}>
          {t(FIGHT.start)}
        </Button>
        <Button tone="plain" onClick={leaveChallenge}>
          {t(FIGHT.back)}
        </Button>
      </div>
    </div>
  )
}

function Arena({ game, guest }: Playing) {
  const { t } = useLang()
  const { fight, done, reward, busy, error, show, open, finish, leave } = useFight()
  const code = useSyncExternalStore(subscribeHash, challengeCode, () => null)
  const rival = code === null ? null : decodeChallenge(code)
  const mine = buildOf(game)

  const start = (stage: number | null) => open(() => startFight(stage))
  const accept = () => {
    if (mine && rival) show({ id: null, stage: null, events: simulateBattle(mine, rival, randomSeed()) })
  }

  if (fight && !done) return <BattleView events={fight.events} onEnd={finish} />
  if (fight) {
    const won = summarizeBattle(fight.events).winner === 'a'
    const next = fight.stage !== null && won && fight.stage < OPPONENTS.length ? fight.stage + 1 : null
    return (
      <FightResult events={fight.events} reward={reward} note={<ErrorNote error={error} />}>
        <Button tone="gold" disabled={busy} onClick={() => (fight.id === null ? accept() : start(next ?? fight.stage))}>
          {t(next === null ? FIGHT.retry : FIGHT.next)}
        </Button>
        <LinkButton href="/oficina/" tone="cream">
          {t(FIGHT.repair)}
        </LinkButton>
        <Button tone="plain" onClick={leave}>
          {t(FIGHT.back)}
        </Button>
      </FightResult>
    )
  }
  if (!mine) {
    return (
      <Panel className="flex flex-col gap-3">
        <ErrorNote error={errorText('robo-incompleto')} />
        <LinkButton href="/oficina/">{t(FIGHT.repair)}</LinkButton>
      </Panel>
    )
  }
  return (
    <div className="flex flex-col gap-4">
      <ErrorNote error={code !== null && !rival ? errorText('desafio-invalido') : error} />
      {rival ? <Challenge rival={rival} busy={busy} onAccept={accept} /> : <FightLobby game={game} guest={guest} mine={mine} busy={busy} onStart={start} />}
    </div>
  )
}

export function FightScreen() {
  const { t } = useLang()
  return <Screen title={t(FIGHT.title)}>{(playing) => <Arena {...playing} />}</Screen>
}
