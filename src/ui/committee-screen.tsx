'use client'

import { useState } from 'react'
import { ANIMES } from '@/data/animes'
import { CANDIDATES, type Candidate } from '@/data/candidates'
import { RULES } from '@/data/economy'
import { COMMITTEE } from '@/i18n/social'
import { NAV } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { CandidateVotes } from '@/net/types'
import { act } from '@/state/session'
import { ErrorNote } from './bits'
import { Button } from './button'
import { PilotPhoto } from './pilot-photo'
import { Screen } from './screen'
import { Skeleton } from './skeleton'
import { Select } from './tabs'
import { useAction } from './use-action'
import { useRemote } from './use-remote'

const loadVotes = () => rpc('get_committee', {})
const animeName = (id: number) => ANIMES.find((anime) => anime.id === id)?.label ?? ''

function CandidateCard({ person, votes, share, busy, full, onVote }: { person: Candidate; votes: CandidateVotes; share: number; busy: boolean; full: boolean; onVote: () => void }) {
  const { t } = useLang()
  return (
    <li className={`panel flex flex-col overflow-hidden ${votes.mine ? 'outline-3 outline-energy' : ''}`}>
      <PilotPhoto pilot={{ image: person.image, classId: 'caos' }} className="aspect-[4/5] w-full" />
      <div className="flex flex-1 flex-col gap-2 border-t-3 border-night p-3">
        <h2 className="text-lg leading-tight font-bold">
          {person.name}
          <span className="block text-base font-medium text-soft">{animeName(person.animeId)}</span>
        </h2>
        <div className="mt-auto">
          <p className="font-bold tabular-nums">{t(COMMITTEE.votes, { count: votes.votes })}</p>
          <span aria-hidden="true" className="block h-2.5 overflow-hidden rounded-full bg-night">
            <span className="block h-full origin-left rounded-full bg-energy transition-transform duration-500" style={{ transform: `scaleX(${share})` }} />
          </span>
        </div>
        <Button tone={votes.mine ? 'plain' : 'energy'} disabled={busy || (full && !votes.mine)} onClick={onVote}>
          {t(votes.mine ? COMMITTEE.unvote : COMMITTEE.vote)}
        </Button>
      </div>
    </li>
  )
}

function Committee() {
  const { t } = useLang()
  const [anime, setAnime] = useState('0')
  const { data, error: loadError, reload } = useRemote(loadVotes)
  const { run, busy, error } = useAction()
  const votes = new Map((data ?? []).map((entry) => [entry.id, entry]))
  const mine = (data ?? []).filter((entry) => entry.mine).length
  const top = Math.max(1, ...(data ?? []).map((entry) => entry.votes))
  const shown = CANDIDATES.flatMap((person) => {
    const entry = votes.get(person.id)
    return entry && (anime === '0' || String(person.animeId) === anime) ? [{ person, entry }] : []
  }).sort((a, b) => b.entry.votes - a.entry.votes)
  const vote = (entry: CandidateVotes) =>
    void run(async () => {
      await act(() => rpc('cast_vote', { p_candidate: entry.id, p_on: !entry.mine }), false)
      await reload()
    })
  return (
    <div className="flex flex-col gap-4">
      <p>{t(COMMITTEE.intro)}</p>
      <div className="flex flex-wrap items-center gap-4">
        <Select label={t(COMMITTEE.anime)} value={anime} onChange={setAnime} options={[{ id: '0', label: t(COMMITTEE.allAnimes) }, ...ANIMES.map(({ id, label }) => ({ id: String(id), label }))]} />
        {data && <strong className="text-lg text-gold">{t(COMMITTEE.left, { count: RULES.maxVotes - mine })}</strong>}
      </div>
      <ErrorNote error={error ?? loadError} />
      {data ? (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {shown.map(({ person, entry }) => (
            <CandidateCard key={person.id} person={person} votes={entry} share={entry.votes / top} busy={busy} full={mine >= RULES.maxVotes} onVote={() => vote(entry)} />
          ))}
        </ul>
      ) : (
        !loadError && <Skeleton count={8} className="h-80" grid="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" />
      )}
    </div>
  )
}

export function CommitteeScreen() {
  const { t } = useLang()
  return (
    <Screen title={t(NAV.committee)} account>
      {() => <Committee />}
    </Screen>
  )
}
