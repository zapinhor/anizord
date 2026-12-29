'use client'

import { CUP, leagueOf, type CupPrize } from '@/data/cup'
import { RULES } from '@/data/economy'
import { KITS } from '@/data/kits'
import { cupBuild } from '@/game/cup-build'
import { summarizeBattle } from '@/game/battle/summary'
import { CUP_TEXT } from '@/i18n/arena'
import { FIGHT } from '@/i18n/battle'
import { NAV } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { Cup, CupResult } from '@/net/types'
import { setsOf } from '@/render/battle/rig'
import { packLabel } from '@/state/stock'
import { startCup } from '@/state/session'
import { BattleView } from './battle-view'
import { CoinIcon, ErrorNote, Panel, Steps } from './bits'
import { Button, LinkButton } from './button'
import { FightResult } from './fight-result'
import { NavIcon } from './icons'
import { JokerArt } from './joker-art'
import { KitArt } from './kit-art'
import { PackArt } from './pack-art'
import { RobotArt } from './robot-art'
import { Screen } from './screen'
import { lookOf } from './shop-offers'
import { Skeleton } from './skeleton'
import { duration, longDuration, useServerNow } from './time'
import { useFight } from './use-fight'
import { useRemote } from './use-remote'

const loadCup = () => rpc('get_cup', {})

function Prizes({ prize }: { prize: readonly CupPrize[] }) {
  const { t } = useLang()
  return (
    <ul className="flex flex-wrap gap-4">
      {prize.map((one) => (
        <li key={`${one.kind}:${one.pack}`} className="flex items-center gap-2 font-bold">
          <span className="w-12 shrink-0">{one.kind === 'coringa' ? <JokerArt edition={null} className="w-full rounded-lg" /> : one.kind === 'kit' ? <KitArt kit={one.pack} className="w-full" /> : <PackArt look={lookOf(one)} />}</span>
          <span>
            {one.count}× {t(one.kind === 'coringa' ? CUP_TEXT.joker : one.kind === 'kit' ? KITS[one.pack].label : packLabel(one))}
          </span>
        </li>
      ))}
    </ul>
  )
}

/** As cinco ligas, com a atual em destaque. */
function Leagues({ current }: { current: number }) {
  const { t } = useLang()
  return (
    <ol className="grid grid-cols-5 gap-1.5 sm:gap-3">
      {CUP.map(({ name }, index) => {
        const league = index + 1
        const tone = league === current ? 'bg-gold text-ink' : league < current ? 'bg-energy text-ink' : 'bg-night text-soft'
        return (
          <li key={name.pt} aria-current={league === current ? 'step' : undefined} className={`flex flex-col items-center rounded-xl border-3 border-night p-2 text-center leading-tight font-bold ${tone}`}>
            <NavIcon id="taca" />
            <span className="sr-only sm:not-sr-only">{t(name)}</span>
          </li>
        )
      })}
    </ol>
  )
}

/** Os rivais da liga, na ordem em que aparecem. */
function Ladder({ league, run }: { league: number; run: number }) {
  const { t } = useLang()
  return (
    <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {leagueOf(league)?.rivals.map((rival, index) => {
        const { parts, weapons } = cupBuild(rival)
        const beaten = index < run
        const now = index === run
        return (
          <li key={rival.seed} className={`panel overflow-hidden ${now ? 'outline-4 outline-gold' : ''}`}>
            <div className="halftone relative flex justify-center border-b-3 border-night">
              <RobotArt sets={setsOf(parts)} weapons={weapons} label="" className={`w-40 -scale-x-100 ${beaten ? 'opacity-35' : ''}`} />
              <span className="absolute top-2 left-2 rounded-lg bg-ink px-2 font-bold text-white">{index + 1}</span>
              {(beaten || now) && (
                <span className={`absolute top-2 right-2 rounded-lg border-2 border-night px-2 font-bold text-ink ${beaten ? 'bg-energy' : 'bg-gold'}`}>{t(beaten ? CUP_TEXT.beaten : CUP_TEXT.now)}</span>
              )}
            </div>
            <p className="p-2 text-center text-lg leading-tight font-bold">{t(rival.name)}</p>
          </li>
        )
      })}
    </ol>
  )
}

function Table({ rows }: { rows: Cup['table'] }) {
  const { t } = useLang()
  return (
    <section>
      <h2 className="mb-2 font-display text-3xl">{t(CUP_TEXT.table)}</h2>
      <ol className="flex flex-col gap-2">
        {rows.map((row, index) => (
          <li key={row.name} className={`panel flex flex-wrap items-center gap-x-4 px-3 py-2 ${row.mine ? 'outline-3 outline-energy' : ''}`}>
            <span className="w-6 font-display text-xl text-gold">{index + 1}</span>
            <strong className="min-w-32 flex-1 text-lg">{row.name}</strong>
            <span className="font-semibold">{t(leagueOf(row.league)?.name ?? NAV.cup)}</span>
            <span className="text-soft">{row.champion ? t(CUP_TEXT.tableChampion) : t(CUP_TEXT.tableRow, { count: row.best })}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Overview({ cup, busy, onStart }: { cup: Cup; busy: boolean; onStart: () => void }) {
  const { t } = useLang()
  const now = useServerNow()
  const league = leagueOf(cup.league)
  if (!league) return null
  const rounds = league.rivals.length
  return (
    <div className="flex flex-col gap-5">
      <Leagues current={cup.league} />
      <Panel className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-3">
          <h2 className="font-display text-4xl leading-tight">{t(league.name)}</h2>
          {cup.champion && <p className="text-lg font-bold text-gold">{t(CUP_TEXT.champion)}</p>}
          <p className="text-lg font-bold">{t(CUP_TEXT.round, { round: cup.run + 1, rounds })}</p>
          <Steps done={cup.run} total={rounds} />
          <Button tone="gold" disabled={busy || (cup.run === 0 && cup.runsLeft === 0)} onClick={onStart}>
            {t(cup.run > 0 ? CUP_TEXT.next : CUP_TEXT.start)}
          </Button>
          <p>
            {t(CUP_TEXT.runs, { count: cup.runsLeft, total: RULES.cupRunsPerDay })}{' '}
            {cup.runsLeft < RULES.cupRunsPerDay && <span className="text-soft">{t(CUP_TEXT.renews, { time: duration(cup.renewsAt - now) })}</span>}
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <h3 className="font-display text-2xl">{t(CUP_TEXT.prize)}</h3>
          {cup.champion ? <p className="text-soft">{t(CUP_TEXT.prizeOnce)}</p> : <Prizes prize={league.prize} />}
          <p className="flex items-center gap-2 font-bold text-gold">
            <CoinIcon /> {t(CUP_TEXT.coins, { count: league.coins })}
          </p>
          <p className="text-soft">{t(CUP_TEXT.season, { time: longDuration(cup.endsAt - now) })}</p>
        </div>
      </Panel>
      <Ladder league={cup.league} run={cup.run} />
      <p className="text-soft">{t(CUP_TEXT.guests)}</p>
      <Table rows={cup.table} />
    </div>
  )
}

/** O que a luta mudou na sequência, junto do resultado. */
function RunNote({ result }: { result: CupResult }) {
  const { t } = useLang()
  const league = leagueOf(result.league)
  if (result.promoted && league) {
    return (
      <Panel title={t(CUP_TEXT.promoted)} className="flex animate-pop flex-col gap-3 outline-4 outline-gold">
        <p>{t(CUP_TEXT.promotedText, { league: t(league.name) })}</p>
        <Prizes prize={result.prize} />
      </Panel>
    )
  }
  return (
    <Panel className="flex flex-col gap-2">
      <Steps done={result.run} total={result.rounds} />
      <p className="text-lg font-bold">{result.over ? t(CUP_TEXT.ended, { count: result.run }) : t(CUP_TEXT.going, { count: result.rounds - result.run })}</p>
    </Panel>
  )
}

function Championship() {
  const { t } = useLang()
  const { data: cup, error: loadError, reload } = useRemote(loadCup)
  const { fight, done, reward, busy, error, open, finish, leave } = useFight()
  const start = () => open(startCup)
  const back = () => {
    leave()
    void reload()
  }
  if (fight && !done) return <BattleView events={fight.events} onEnd={finish} />
  if (fight) {
    const result = reward?.cup
    const again = summarizeBattle(fight.events).winner === 'a' && result && !result.over
    return (
      <FightResult
        events={fight.events}
        reward={reward}
        note={
          <>
            <ErrorNote error={error} />
            {result && <RunNote result={result} />}
          </>
        }
      >
        {again && (
          <Button tone="gold" disabled={busy} onClick={start}>
            {t(CUP_TEXT.next)}
          </Button>
        )}
        {result?.promoted && (
          <LinkButton href="/loja/" tone="gold">
            {t(CUP_TEXT.open)}
          </LinkButton>
        )}
        <LinkButton href="/oficina/" tone="cream">
          {t(FIGHT.repair)}
        </LinkButton>
        <Button tone="plain" disabled={busy} onClick={back}>
          {t(CUP_TEXT.back)}
        </Button>
      </FightResult>
    )
  }
  return (
    <div className="flex flex-col gap-4">
      <p>{t(CUP_TEXT.intro)}</p>
      <ErrorNote error={error ?? loadError} />
      {cup ? <Overview cup={cup} busy={busy} onStart={start} /> : !loadError && <Skeleton count={3} className="h-40" grid="grid gap-4" />}
    </div>
  )
}

export function CupScreen() {
  const { t } = useLang()
  return (
    <Screen title={t(NAV.cup)} account>
      {() => <Championship />}
    </Screen>
  )
}
