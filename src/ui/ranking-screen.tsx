'use client'

import { useState } from 'react'
import { fromSnapshot } from '@/game/snapshot'
import { RANKING } from '@/i18n/ranking'
import { NAV, UI } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { FeedEntry, GameState, RankedPlayer } from '@/net/types'
import { setsOf } from '@/render/battle/rig'
import { newsLine, timeAgo } from '@/state/news'
import { ErrorNote } from './bits'
import { LinkButton } from './button'
import { RobotArt } from './robot-art'
import { Screen } from './screen'
import { Tabs } from './tabs'
import { useServerNow } from './time'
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
        {build && <RobotArt sets={setsOf(build.parts)} label="" className="w-full" />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col leading-tight">
        <span className="truncate text-lg font-bold">{player.name}</span>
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

function NewsRow({ entry }: { entry: FeedEntry }) {
  const { t } = useLang()
  const now = useServerNow()
  const line = newsLine(entry)
  if (!line) return null
  const ago = timeAgo(now - entry.at)
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-4 border-b-2 border-night py-3 last:border-0">
      <span className="font-semibold">{t(line.text, { ...line.values, item: line.item ? t(line.item) : '' })}</span>
      <span className="text-sm text-soft">{t(ago.text, { count: ago.count })}</span>
    </li>
  )
}

const loadRanking = () => rpc('get_ranking', {})

function Ranking({ game }: { game: GameState }) {
  const { t } = useLang()
  const [view, setView] = useState<View>('trofeus')
  const { data, error } = useRemote(loadRanking)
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
        !error && <p className="py-10 text-center text-soft">{t(UI.loading)}</p>
      ) : view === 'trofeus' ? (
        <>
          <p>
            <strong>{t(RANKING.yourPlace, { position: data.position, count: game.player.trophies })}</strong> <span className="text-soft">{t(RANKING.howTo)}</span>
          </p>
          <ol className="grid gap-3 lg:grid-cols-2">
            {data.players.map((player) => (
              <PlayerRow key={player.name} player={player} />
            ))}
          </ol>
        </>
      ) : data.feed.length === 0 ? (
        empty
      ) : (
        <ul className="panel px-4">
          {data.feed.map((entry, index) => (
            <NewsRow key={`${entry.at}-${index}`} entry={entry} />
          ))}
        </ul>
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
