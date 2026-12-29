'use client'

import { useState } from 'react'
import { BATTLE_VERSION } from '@/data/balance'
import { leagueOf } from '@/data/cup'
import { OPPONENTS } from '@/data/opponents'
import type { GameText } from '@/data/text'
import type { BattleEvent } from '@/game/battle/events'
import { simulateBattle } from '@/game/battle/simulate'
import { summarizeBattle } from '@/game/battle/summary'
import { fromSnapshot } from '@/game/snapshot'
import { useLang } from '@/i18n/use-lang'
import { GameError } from '@/net/request'
import type { CupRound, FightReward, FightStart } from '@/net/types'
import { codeOf, finishFight } from '@/state/session'
import { errorText, useAction } from './use-action'

export interface Fight {
  /** null: desafio por link, que não é registrado. */
  readonly id: string | null
  readonly stage: number | null
  readonly cup?: CupRound
  readonly events: readonly BattleEvent[]
}

/** Nome do robô do jogo que veio lutar. Robô de jogador já traz o nome dele. */
function npcName({ npc, cup, opponent }: FightStart): GameText | undefined {
  if (npc !== null) return OPPONENTS.find(({ stage }) => stage === npc)?.name
  return cup && opponent === null ? leagueOf(cup.league)?.rivals[cup.round - 1]?.name : undefined
}

/** Uma luta do começo ao fim: pede ao banco, passa na tela e registra o resultado. */
export function useFight() {
  const { t } = useLang()
  const { run, busy, error, setError } = useAction()
  const [fight, setFight] = useState<Fight | null>(null)
  const [done, setDone] = useState(false)
  const [reward, setReward] = useState<FightReward | null | undefined>(undefined)

  const show = (next: Fight) => {
    setReward(undefined)
    setDone(false)
    setFight(next)
    window.scrollTo({ top: 0 })
  }
  const open = (request: () => Promise<FightStart>) =>
    void run(async () => {
      const opened = await request()
      if (opened.version !== BATTLE_VERSION) throw new GameError('versao-antiga')
      const [left, right] = [fromSnapshot(opened.mine), fromSnapshot(opened.theirs)]
      if (!left || !right) throw new GameError('versao-antiga')
      const name = npcName(opened)
      show({ id: opened.id, stage: opened.stage, cup: opened.cup, events: simulateBattle(left, { ...right, name: name ? t(name) : right.name }, opened.seed) })
    })
  const finish = () => {
    if (!fight || done) return
    setDone(true)
    if (fight.id === null) return
    setReward(null)
    finishFight(fight.id, summarizeBattle(fight.events).winner === 'a').then(setReward, (caught: unknown) => {
      setReward(undefined)
      setError(errorText(codeOf(caught)))
    })
  }
  const leave = () => {
    setFight(null)
    setError(null)
  }
  return { fight, done, reward, busy: busy || reward === null, error, show, open, finish, leave }
}
