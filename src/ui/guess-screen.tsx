'use client'

import { useState } from 'react'
import { play } from '@/audio/engine'
import { coins as coinSound } from '@/audio/sounds'
import { BATTLE_VERSION } from '@/data/balance'
import { leagueOf } from '@/data/cup'
import { RULES } from '@/data/economy'
import type { BattleEvent } from '@/game/battle/events'
import { simulateBattle } from '@/game/battle/simulate'
import { summarizeBattle } from '@/game/battle/summary'
import { buildProfile } from '@/game/profile'
import { crewOf, type RobotBuild } from '@/game/robot'
import { fromSnapshot } from '@/game/snapshot'
import { GUESS_TEXT } from '@/i18n/arena'
import { NAV } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { GameError } from '@/net/request'
import { rpc } from '@/net/rpc'
import type { GameState, Guess, GuessResult, GuessSide, Side } from '@/net/types'
import { stacksOf } from '@/state/items'
import { act } from '@/state/session'
import { BattleView } from './battle-view'
import { ErrorNote, Panel } from './bits'
import { Button } from './button'
import { FaceOff } from './face-off'
import { ITEM_GRID, ItemCard, ItemFace } from './item-card'
import { Screen } from './screen'
import { Skeleton } from './skeleton'
import { duration, useServerNow } from './time'
import { useAction } from './use-action'
import { useRemote } from './use-remote'
import { WeaponLine } from './weapon-note'

const loadGuess = () => rpc('get_guess', {})

type Open = NonNullable<Guess['guess']>
interface Watching {
  readonly id: string
  readonly pick: Side
  readonly item: string
  readonly events: readonly BattleEvent[]
}
interface Outcome extends GuessResult {
  readonly item: string
  readonly winner: string
}

/** Robô de um lado, com o nome no idioma da tela. */
function useSideBuild() {
  const { t } = useLang()
  return ({ robot, league, round }: GuessSide): RobotBuild | null => {
    const build = fromSnapshot(robot)
    const name = league && round ? leagueOf(league)?.rivals[round - 1]?.name : undefined
    return build && name ? { ...build, name: t(name) } : build
  }
}

function Sheet({ build, side, picked, disabled, onPick }: { build: RobotBuild; side: GuessSide; picked: boolean; disabled: boolean; onPick: () => void }) {
  const { t } = useLang()
  const crew = crewOf(build)
  const profile = buildProfile(build)
  return (
    <Panel className={`flex flex-col gap-2 ${picked ? 'outline-4 outline-gold' : ''}`}>
      <h2 className="font-display text-2xl leading-tight break-words">{build.name}</h2>
      {side.player && <p className="text-soft">{t(GUESS_TEXT.ownedBy, { name: side.player })}</p>}
      <p className="flex flex-wrap gap-x-4 font-bold tabular-nums">
        <span className="text-energy">{t(GUESS_TEXT.hull, { count: profile.maxHp })}</span>
        <span className="text-gold">{t(GUESS_TEXT.attack, { count: profile.attack })}</span>
      </p>
      <ul className="flex flex-1 flex-col gap-1">
        {crew &&
          profile.weapons.map((weapon) => (
            <li key={weapon.slot}>
              <WeaponLine weapon={weapon} pilot={crew[weapon.slot].classId} torso={build.parts.tronco.set} />
            </li>
          ))}
      </ul>
      <Button tone={picked ? 'gold' : 'flame'} aria-pressed={picked} disabled={disabled} onClick={onPick}>
        {t(picked ? GUESS_TEXT.picked : GUESS_TEXT.pick)}
      </Button>
    </Panel>
  )
}

function Ballot({ open, game, busy, onWatch }: { open: Open; game: GameState; busy: boolean; onWatch: (pick: Side, item: string) => void }) {
  const { t } = useLang()
  const buildOf = useSideBuild()
  const [pick, setPick] = useState<Side | null>(open.pick)
  const [item, setItem] = useState<string | null>(open.item)
  const [a, b] = [buildOf(open.a), buildOf(open.b)]
  if (!a || !b) return null
  const placed = open.pick !== null
  const stacks = stacksOf(game.items.filter((one) => one.kind === 'arma' && one.busy !== 'leilao' && (one.tune ?? 0) < RULES.maxTune))
  return (
    <div className="flex flex-col gap-5">
      <section className="panel overflow-hidden">
        <FaceOff left={a} right={b} captions={[<strong key="a" className="text-xl break-words">{a.name}</strong>, <strong key="b" className="text-xl break-words">{b.name}</strong>]} />
      </section>
      <h2 className="font-display text-3xl">{t(GUESS_TEXT.who)}</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <Sheet build={a} side={open.a} picked={pick === 'a'} disabled={busy || placed} onPick={() => setPick('a')} />
        <Sheet build={b} side={open.b} picked={pick === 'b'} disabled={busy || placed} onPick={() => setPick('b')} />
      </div>
      {!placed && (
        <section>
          <h2 className="mb-2 font-display text-3xl">{t(GUESS_TEXT.weapon)}</h2>
          {stacks.length === 0 ? (
            <p className="text-soft">{t(GUESS_TEXT.noWeapon)}</p>
          ) : (
            <ul className={ITEM_GRID}>
              {stacks.map(({ key, items, top }) => (
                <li key={key}>
                  <ItemCard item={top} count={items.length} selected={items.some(({ id }) => id === item)} onClick={() => setItem(top.id)} />
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
      {pick && item && (
        <Button tone="gold" disabled={busy} onClick={() => onWatch(pick, item)} className="sticky bottom-20 z-10 self-center px-10 lg:bottom-4">
          {t(GUESS_TEXT.watch)}
        </Button>
      )}
    </div>
  )
}

function Verdict({ outcome, game, onNext }: { outcome: Outcome; game: GameState; onNext: () => void }) {
  const { t } = useLang()
  const item = game.items.find(({ id }) => id === outcome.item)
  return (
    <Panel className="mx-auto flex max-w-xl flex-col items-center gap-4 text-center">
      <h2 className={`-rotate-2 animate-pop rounded-xl border-4 border-night px-6 py-1 font-display text-4xl text-ink ${outcome.right ? 'bg-gold' : 'bg-white'}`}>{t(outcome.right ? GUESS_TEXT.right : GUESS_TEXT.wrong)}</h2>
      <p className="text-lg">{t(GUESS_TEXT.winner, { name: outcome.winner })}</p>
      {outcome.right && item && (
        <div className="w-44 animate-pop">
          <ItemFace item={item} />
        </div>
      )}
      {outcome.right && <p className="text-lg font-bold">{outcome.tune === null ? t(GUESS_TEXT.gone) : t(GUESS_TEXT.gain, { bonus: outcome.bonus, tune: outcome.tune })}</p>}
      <Button tone="gold" onClick={onNext}>
        {t(GUESS_TEXT.another)}
      </Button>
    </Panel>
  )
}

function Guesses({ game }: { game: GameState }) {
  const { t } = useLang()
  const now = useServerNow()
  const buildOf = useSideBuild()
  const { data, error: loadError, reload } = useRemote(loadGuess)
  const { run, busy, error } = useAction()
  const [watching, setWatching] = useState<Watching | null>(null)
  const [outcome, setOutcome] = useState<Outcome | null>(null)

  const watch = (open: Open) => (pick: Side, item: string) =>
    void run(async () => {
      const [a, b] = [buildOf(open.a), buildOf(open.b)]
      if (!a || !b) throw new GameError('versao-antiga')
      const { seed, version } = open.seed === null ? await act(() => rpc('place_guess', { p_guess: open.id, p_item: item, p_pick: pick }), false) : { seed: open.seed, version: open.version }
      if (version !== BATTLE_VERSION) throw new GameError('versao-antiga')
      setWatching({ id: open.id, pick, item, events: simulateBattle(a, b, seed) })
      window.scrollTo({ top: 0 })
    })
  const finish = () => {
    if (!watching) return
    const { winner } = summarizeBattle(watching.events)
    const [start] = watching.events
    const name = start?.type === 'start' ? start.robots[winner].name : ''
    setWatching(null)
    void run(async () => {
      const result = await act(() => rpc('finish_guess', { p_guess: watching.id, p_winner: winner }))
      if (result.right) play(coinSound)
      setOutcome({ ...result, item: watching.item, winner: name })
    }).then((saved) => {
      if (!saved) void reload()
    })
  }
  const next = () => {
    void reload().then(() => setOutcome(null))
  }

  if (watching) return <BattleView events={watching.events} onEnd={finish} />
  if (outcome) return <Verdict outcome={outcome} game={game} onNext={next} />
  return (
    <div className="flex flex-col gap-4">
      <p>{t(GUESS_TEXT.intro, { step: RULES.tuneStep, max: RULES.maxTune })}</p>
      <p className="font-bold">{t(GUESS_TEXT.left, { count: data?.left ?? game.guessesLeft, total: RULES.guessesPerCycle })}</p>
      <ErrorNote error={error ?? loadError} />
      {!data ? (
        !loadError && <Skeleton count={2} className="h-60" grid="grid gap-4" />
      ) : data.guess ? (
        <Ballot key={data.guess.id} open={data.guess} game={game} busy={busy} onWatch={watch(data.guess)} />
      ) : (
        <Panel>
          <p className="text-lg">{t(GUESS_TEXT.none, { time: duration(game.nextCycleAt - now) })}</p>
        </Panel>
      )}
    </div>
  )
}

export function GuessScreen() {
  const { t } = useLang()
  return (
    <Screen title={t(NAV.guesses)} account>
      {({ game }) => <Guesses game={game} />}
    </Screen>
  )
}
