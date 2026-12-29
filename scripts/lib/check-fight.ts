import { BATTLE_VERSION } from '@/data/balance'
import { simulateBattle } from '@/game/battle/simulate'
import { summarizeBattle } from '@/game/battle/summary'
import { fromSnapshot } from '@/game/snapshot'

export type Verdict = 'certa' | 'falsa' | 'outra-versao' | 'robo-invalido'

/** Refaz a luta guardada. Derrota nunca é falsa: quem fecha a página no meio também perde. No palpite, vale o vencedor que o navegador disse. */
export function checkFight(row: Readonly<Record<string, unknown>>): Verdict {
  const claimed = row.guess ? row.winner : 'a'
  if (!row.guess && row.status !== 'vitoria') return 'certa'
  if (row.version !== BATTLE_VERSION) return 'outra-versao'
  const [mine, theirs] = [fromSnapshot(row.robot_a), fromSnapshot(row.robot_b)]
  if (!mine || !theirs || typeof row.seed !== 'number') return 'robo-invalido'
  return summarizeBattle(simulateBattle(mine, theirs, row.seed)).winner === claimed ? 'certa' : 'falsa'
}
