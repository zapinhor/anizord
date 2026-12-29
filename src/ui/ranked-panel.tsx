'use client'

import { RULES } from '@/data/economy'
import { OPPONENTS } from '@/data/opponents'
import type { RobotBuild } from '@/game/robot'
import { fromSnapshot } from '@/game/snapshot'
import { RIVAL } from '@/i18n/arena'
import { FIGHT } from '@/i18n/battle'
import { UI } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { GameState } from '@/net/types'
import { act } from '@/state/session'
import { Coins, ErrorNote, Steps } from './bits'
import { Button } from './button'
import { FaceOff } from './face-off'
import { NavIcon } from './icons'
import { useAction } from './use-action'
import { useRemote } from './use-remote'

const loadRival = () => rpc('get_rival', {})

/** Vitórias seguidas até a próxima coroa e as coroas guardadas. */
function Streak({ game }: { game: GameState }) {
  const { t } = useLang()
  const { streak, bestStreak, crowns } = game.player
  const step = streak % RULES.winsPerCrown
  return (
    <div className="flex flex-col gap-2">
      <p className="flex flex-wrap items-baseline justify-between gap-x-4">
        <strong className="text-lg">{t(RIVAL.streak, { count: streak })}</strong>
        <span className="text-soft">{t(RIVAL.best, { count: bestStreak })}</span>
      </p>
      <Steps done={streak > 0 && step === 0 ? RULES.winsPerCrown : step} total={RULES.winsPerCrown} />
      <p className="flex flex-wrap items-center gap-x-3">
        <span className={`flex items-center gap-1.5 font-bold ${crowns > 0 ? 'text-gold' : 'text-soft'}`}>
          <NavIcon id="coroa" /> {t(RIVAL.crowns, { count: crowns })}
        </span>
        <span className="text-soft">{t(crowns > 0 ? RIVAL.crownUse : RIVAL.toCrown, { goal: RULES.winsPerCrown })}</span>
      </p>
    </div>
  )
}

/** Luta de ranking: quem vem aí, a série e o botão de trocar de rival. */
export function RankedPanel({ game, mine, busy, onStart }: { game: GameState; mine: RobotBuild; busy: boolean; onStart: () => void }) {
  const { t } = useLang()
  const { data: rival, error, reload } = useRemote(loadRival)
  const { run, busy: swapping, error: swapError } = useAction()
  const robot = rival && fromSnapshot(rival.robot)
  const npc = rival && OPPONENTS.find(({ stage }) => stage === rival.npc)
  const skip = () =>
    void run(async () => {
      await act(() => rpc('skip_rival', {}))
      await reload()
    })
  return (
    <section className="panel overflow-hidden">
      <FaceOff
        left={mine}
        right={robot}
        captions={[
          <p key="eu" className="leading-tight">
            <span className="block text-soft">{t(FIGHT.yourMecha)}</span>
            <span className="block text-xl font-bold break-words">{mine.name}</span>
            <span className="font-semibold text-gold tabular-nums">{t(UI.trophies, { count: game.player.trophies })}</span>
          </p>,
          <p key="rival" className="leading-tight" aria-live="polite">
            <span className="block text-soft">{t(RIVAL.next)}</span>
            <span className="block text-xl font-bold break-words">{rival ? (npc ? t(npc.name) : rival.name) : t(RIVAL.searching)}</span>
            {rival && <span className="font-semibold text-gold tabular-nums">{t(UI.trophies, { count: rival.trophies })}</span>}
          </p>,
        ]}
      />
      <div className="flex flex-col gap-4 border-t-3 border-night p-4">
        <ErrorNote error={swapError ?? error} />
        <div className="flex flex-wrap gap-3">
          <Button tone="gold" disabled={busy || swapping} onClick={onStart} className="flex-1 basis-48">
            {t(FIGHT.start)}
          </Button>
          <Button tone="plain" disabled={busy || swapping || !rival || game.player.coins < RULES.skipPrice} onClick={skip}>
            {t(RIVAL.skip)} <Coins amount={RULES.skipPrice} />
          </Button>
        </div>
        <Streak game={game} />
        <p className="text-soft">{t(RIVAL.paid, { left: game.player.paidFightsLeft })}</p>
      </div>
    </section>
  )
}
