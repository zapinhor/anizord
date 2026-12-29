'use client'

import Link from 'next/link'
import { useState } from 'react'
import { play } from '@/audio/engine'
import { coins } from '@/audio/sounds'
import { GAME_NAME } from '@/config'
import { RULES } from '@/data/economy'
import { OPPONENTS } from '@/data/opponents'
import { POST_BY_ID } from '@/data/posts'
import { ACCOUNT, HOME } from '@/i18n/account'
import { POST } from '@/i18n/places'
import { BOX, GIGS } from '@/i18n/systems'
import { NAV } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { GameState } from '@/net/types'
import { setsOf } from '@/render/battle/rig'
import { wholeSet } from '@/render/svg'
import { buildOf } from '@/state/robot-items'
import { act, playAsGuest, refresh, useSession } from '@/state/session'
import { ErrorNote, Panel, Steps } from './bits'
import { Button, LinkButton } from './button'
import { HomeCommunity } from './home-community'
import { openingOf, type Opening } from './opening'
import { OpeningScene } from './opening-scene'
import { cycleBoxLook } from './pack-art'
import { RobotArt } from './robot-art'
import { Screen } from './screen'
import { duration, useServerNow } from './time'
import { useAction } from './use-action'

function CyclePanel({ game }: { game: GameState }) {
  const { t } = useLang()
  const now = useServerNow()
  const { run, busy, error } = useAction()
  const left = game.nextCycleAt - now
  const { pending, income } = game.player
  const claim = () =>
    void run(async () => {
      await act(() => rpc('claim_cycle', {}))
      play(coins)
    })
  const stored = income > 0 ? Math.min(RULES.maxCycles, Math.ceil(pending / income)) : 0
  return (
    <Panel title={t(HOME.cycle)} className="flex flex-col gap-3">
      <p className="text-soft">{t(HOME.cycleText, { count: income })}</p>
      <Steps done={stored} total={RULES.maxCycles} className="bg-energy" />
      <ErrorNote error={error} />
      {left > 0 ? (
        <Button tone="energy" disabled={busy || pending <= 0} onClick={claim}>
          {t(HOME.collect, { count: pending })}
        </Button>
      ) : (
        <Button tone="energy" disabled={busy} onClick={() => void run(refresh)}>
          {t(HOME.newCycle)}
        </Button>
      )}
      <p>
        {t(HOME.nextCycle, { time: duration(left) })}. {t(HOME.cycleLimit, { count: RULES.maxCycles })}
      </p>
    </Panel>
  )
}

function BoxPanel({ game }: { game: GameState }) {
  const { t } = useLang()
  const { run, busy, error } = useAction()
  const [opening, setOpening] = useState<Opening | null>(null)
  const { boxes } = game.player
  const open = () =>
    void run(async () => {
      const { items } = await act(() => rpc('open_cycle_box', {}))
      setOpening(openingOf(items, game.items))
    })
  return (
    <Panel title={t(BOX.title)} className="flex flex-col gap-3">
      <p className="text-soft">{t(BOX.text, { count: RULES.maxCycles, cards: RULES.cardsPerPack })}</p>
      <ErrorNote error={error} />
      <Button tone="gold" disabled={busy || boxes <= 0} onClick={open}>
        {boxes > 0 ? t(BOX.open, { count: boxes }) : t(BOX.empty)}
      </Button>
      {opening && (
        <OpeningScene key={opening.items[0]?.id} title={t(BOX.title)} wrapped={{ packs: [{ look: cycleBoxLook(BOX.title), items: opening.items }] }} opening={opening} onClose={() => setOpening(null)}>
          <ErrorNote error={error} />
          {boxes > 0 && (
            <Button tone="gold" disabled={busy} onClick={open}>
              {t(BOX.open, { count: boxes })}
            </Button>
          )}
        </OpeningScene>
      )}
    </Panel>
  )
}

function Dashboard({ game, guest }: { game: GameState; guest: boolean }) {
  const { t } = useLang()
  const build = buildOf(game)
  const sets = build ? setsOf(build.parts) : null
  const now = useServerNow()
  const jobsDone = game.gigs.filter(({ endsAt }) => endsAt <= now).length
  const prizes = game.posts.reduce((sum, { post, points }) => sum + Math.floor(points / (POST_BY_ID.get(post)?.goal ?? Infinity)), 0)
  const next = OPPONENTS.find(({ stage }) => !game.campaign.includes(stage))
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <section className="halftone flex flex-col items-center justify-center gap-4 rounded-2xl border-3 border-night p-4 pb-6 text-ink">
        <h2 className="font-display text-3xl leading-tight">{game.robot.name}</h2>
        {sets && <RobotArt sets={sets} label={game.robot.name} className="w-full max-w-lg" />}
        <div className="flex w-full flex-wrap justify-center gap-3">
          <LinkButton href="/lutar/" tone="gold" className="min-w-44 flex-1 text-2xl sm:flex-none">
            {t(NAV.fight)}
          </LinkButton>
          <LinkButton href="/oficina/" className="min-w-44 flex-1 sm:flex-none">
            {t(HOME.openWorkshop)}
          </LinkButton>
        </div>
      </section>
      <div className="flex flex-col gap-4">
        {!guest && <CyclePanel game={game} />}
        {!guest && <BoxPanel game={game} />}
        {jobsDone > 0 && (
          <Link href="/bicos/" className="panel flex min-h-12 items-center p-4 text-lg font-bold text-energy">
            {t(GIGS.waiting, { count: jobsDone })}
          </Link>
        )}
        {prizes > 0 && (
          <Link href="/postos/" className="panel flex min-h-12 items-center p-4 text-lg font-bold text-energy">
            {t(POST.waiting, { count: prizes })}
          </Link>
        )}
        <Panel title={t(HOME.nextOpponent)} className="flex flex-col gap-2">
          {next ? (
            <>
              <p className="text-lg font-bold">{t(HOME.stage, { stage: next.stage, name: t(next.name) })}</p>
              <p className="text-soft">“{t(next.taunt)}”</p>
              <LinkButton href="/lutar/">{t(HOME.face)}</LinkButton>
            </>
          ) : (
            <p>{t(HOME.campaignDone)}</p>
          )}
        </Panel>
        <Panel title={t(HOME.newPilot)} className="flex flex-col gap-3">
          <p className="text-soft">{t(HOME.newPilotText, { done: game.player.pilotWins, total: RULES.winsPerPilot })}</p>
          <Steps done={game.player.pilotWins} total={RULES.winsPerPilot} />
          {!guest && <p className="text-soft">{t(HOME.rankedOnly)}</p>}
        </Panel>
        {game.offersWaiting > 0 && (
          <Link href="/trocas/" className="panel flex min-h-12 items-center p-4 text-lg font-bold text-gold">
            {t(HOME.offers, { count: game.offersWaiting })}
          </Link>
        )}
      </div>
    </div>
  )
}

function Welcome() {
  const { t } = useLang()
  return (
    <div className="panel grid overflow-hidden md:grid-cols-2">
      <div className="halftone flex justify-center">
        <RobotArt sets={{ ...wholeSet('perfurador'), cabeca: 'curinga', bracoEsquerdo: 'guardiao', pernas: 'relampago' }} label="" className="w-72 md:w-full" />
      </div>
      <div className="flex flex-col justify-center gap-4 p-5 md:p-8">
        <h2 className="font-display text-4xl leading-none sm:text-5xl">{t(HOME.pitch)}</h2>
        <p className="text-lg">{t(HOME.pitchText)}</p>
        <LinkButton href="/entrar/" tone="gold" className="text-2xl">
          {t(NAV.login)}
        </LinkButton>
        <Button tone="plain" onClick={playAsGuest}>
          {t(ACCOUNT.guest)}
        </Button>
        <p className="text-soft">{t(ACCOUNT.guestNote)}</p>
      </div>
    </div>
  )
}

export function HomeScreen() {
  const { phase, game } = useSession()
  const { t } = useLang()
  if (phase === 'fora') {
    return (
      <>
        <h1 className="mb-4 font-display text-4xl">{GAME_NAME}</h1>
        <Welcome />
      </>
    )
  }
  return (
    <Screen title={game?.player.name ? game.player.name : t(NAV.home)}>
      {(playing) => (
        <>
          <Dashboard {...playing} />
          {!playing.guest && <HomeCommunity game={playing.game} />}
        </>
      )}
    </Screen>
  )
}
