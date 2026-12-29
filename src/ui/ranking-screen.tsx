'use client'

import { useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { fromSnapshot } from '@/game/snapshot'
import { RANKING } from '@/i18n/ranking'
import { NAV, UI } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { GameState, RankedPlayer } from '@/net/types'
import { setsOf } from '@/render/battle/rig'
import { ErrorNote } from './bits'
import { LinkButton } from './button'
import { FeedList } from './feed-list'
import { PlayerName } from './player-name'
import { PrestigeTag } from './prestige-tag'
import { RobotArt } from './robot-art'
import { Screen } from './screen'
import { Skeleton } from './skeleton'
import { Tabs } from './tabs'
import { useRemote } from './use-remote'

type View = 'trofeus' | 'novidades'

const MEDAL = ['bg-gold text-ink', 'bg-comum text-ink', 'bg-flame text-ink']

function PlayerRow({ player }: { player: RankedPlayer }) {
  const { t } = useLang()
  const build = fromSnapshot(player.robot)
  return (
    <li className={`panel flex items-center gap-3 p-2 pr-3 ${player.mine ? 'outline-3 outline-energy' : ''}`}>
      <span className={`flex size-10 shrink-0 items-center justify-center rounded-lg font-display text-xl ${MEDAL[player.position - 1] ?? 'bg-night text-cream'}`}>{player.position}</span>
      <span className="halftone hidden size-16 shrink-0 items-center justify-center overflow-hidden rounded-lg min-[400px]:flex">
        {build && <RobotArt sets={setsOf(build.parts)} weapons={build.weapons} label="" className="w-full" />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col leading-tight">
        <span className="flex items-center gap-2 text-lg">
          <span className="truncate">
            <PlayerName name={player.name} look={player.look} />
          </span>
          <PrestigeTag level={player.prestige} />
        </span>
        <span className="font-semibold text-gold tabular-nums">{t(UI.trophies, { count: player.trophies })}</span>
        <span className="text-sm text-soft">{t(RANKING.record, { wins: player.wins, losses: player.losses })}</span>
      </span>
      {player.mine ? (
        <span className="rounded-full bg-energy px-3 py-0.5 font-bold text-ink">{t(RANKING.you)}</span>
      ) : (
        <LinkButton href={`/trocas/?com=${encodeURIComponent(player.name)}`} tone="plain">
          {t(RANKING.trade)}
        </LinkButton>
      )}
    </li>
  )
}

const loadRanking = () => rpc('get_ranking', {})

function Ranking({ game }: { game: GameState }) {
  const { t } = useLang()
  const [view, setView] = useState<View>(useSearchParams().get('aba') === 'novidades' ? 'novidades' : 'trofeus')
  const { data, error } = useRemote(loadRanking)
  const above = data?.near.find(({ position }) => position === data.position - 1)
  const empty = <p className="py-10 text-center text-lg text-soft">{t(RANKING.empty)}</p>
  return (
    <div className="flex flex-col gap-4">
      <Tabs
        label={t(NAV.ranking)}
        value={view}
        onChange={setView}
        options={[
          { id: 'trofeus', label: t(RANKING.players) },
          { id: 'novidades', label: t(RANKING.news) },
        ]}
      />
      <ErrorNote error={error} />
      {!data ? (
        !error && <Skeleton count={6} className="h-20" grid="grid gap-3 lg:grid-cols-2" />
      ) : view === 'trofeus' ? (
        <>
          <p>
            <strong>{t(RANKING.yourPlace, { position: data.position, count: game.player.trophies })}</strong> <span className="text-soft">{t(RANKING.howTo)}</span>
          </p>
          {above && <p className="font-semibold text-gold">{t(RANKING.overtake, { count: Math.max(1, above.trophies - game.player.trophies + 1), name: above.name })}</p>}
          {/* Com poucos jogadores, os vizinhos já estão todos na lista de baixo. */}
          {data.players.length > data.near.length && (
            <section className="flex flex-col gap-2">
              <h2 className="font-display text-2xl">{t(RANKING.near)}</h2>
              <ol className="grid gap-3">
                {data.near.map((player) => (
                  <PlayerRow key={player.name} player={player} />
                ))}
              </ol>
            </section>
          )}
          <h2 className="font-display text-2xl">{t(RANKING.top)}</h2>
          <ol className="grid gap-3 lg:grid-cols-2">
            {data.players.map((player) => (
              <PlayerRow key={player.name} player={player} />
            ))}
          </ol>
        </>
      ) : data.feed.length === 0 ? (
        empty
      ) : (
        <div className="panel px-4">
          <FeedList entries={data.feed} />
        </div>
      )}
    </div>
  )
}

export function RankingScreen() {
  const { t } = useLang()
  return (
    <Screen title={t(NAV.ranking)} account>
      {({ game }) => <Ranking game={game} />}
    </Screen>
  )
}
