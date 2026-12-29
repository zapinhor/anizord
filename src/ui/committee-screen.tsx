'use client'

import { useEffect, useRef, useState } from 'react'
import { play } from '@/audio/engine'
import { ballot } from '@/audio/rewards'
import type { Candidate } from '@/data/candidates'
import { RULES } from '@/data/economy'
import { COMMITTEE } from '@/i18n/committee'
import { NAV } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { Proposal, VoteChoice } from '@/net/types'
import { useReducedMotion } from '@/state/preferences'
import { act } from '@/state/session'
import { ErrorNote, Panel } from './bits'
import { Button } from './button'
import { PilotPhoto } from './pilot-photo'
import { animeName, NO, personOf, ProposalView, YES } from './proposal-view'
import { Screen } from './screen'
import { Skeleton } from './skeleton'
import { SuggestDialog } from './suggest-dialog'
import { Tabs } from './tabs'
import { duration, useServerNow } from './time'
import { useAction } from './use-action'
import { useRemote } from './use-remote'

const loadProposals = () => rpc('get_proposals', {})
/** Tempo do carimbo antes de passar para a próxima votação. */
const STAMP_MS = 950

function ProposalCard({ proposal, needed, onOpen }: { proposal: Proposal; needed: number; onOpen: () => void }) {
  const { t } = useLang()
  const now = useServerNow()
  const person = personOf(proposal)
  if (!person) return null
  const { status, choice, yes, no } = proposal
  const waiting = status === 'aberta' && !choice
  return (
    <li>
      <button type="button" onClick={onOpen} aria-label={t(COMMITTEE.see, { name: person.name })} className={`panel flex h-full w-full cursor-pointer flex-col overflow-hidden text-left transition-transform hover:-translate-y-1 ${waiting ? 'outline-3 outline-gold' : ''}`}>
        <span className="relative block">
          <PilotPhoto pilot={{ image: person.image, classId: 'caos' }} className={`aspect-[4/5] w-full ${status === 'recusada' ? 'opacity-50 grayscale' : ''}`} />
          {status !== 'aberta' && (
            <span className="absolute inset-x-3 bottom-3 rounded-lg border-3 border-ink px-2 text-center font-display text-2xl text-ink" style={{ background: status === 'aprovada' ? YES : NO }}>
              {t(COMMITTEE[status])}
            </span>
          )}
        </span>
        <span className="flex w-full flex-1 flex-col gap-1.5 border-t-3 border-night p-3">
          <span className="text-lg leading-tight font-bold">
            {person.name}
            <span className="block text-base font-medium text-soft">{animeName(person.animeId)}</span>
          </span>
          <span className="mt-auto flex gap-1.5" aria-hidden="true">
            {[{ color: YES, count: yes }, { color: NO, count: no }].map(({ color, count }) => (
              <span key={color} className="block h-2.5 flex-1 overflow-hidden rounded-full bg-night">
                <span className="block h-full origin-left rounded-full" style={{ background: color, transform: `scaleX(${Math.min(1, count / needed)})` }} />
              </span>
            ))}
          </span>
          <span className="flex justify-between text-sm font-semibold tabular-nums">
            <span className="text-energy">
              {t(COMMITTEE.yesCount)}: {yes}
            </span>
            <span className="text-alert">
              {t(COMMITTEE.noCount)}: {no}
            </span>
          </span>
          {status === 'aberta' && <span className="text-sm text-soft tabular-nums">{t(COMMITTEE.closes, { time: duration(proposal.closesAt - now) })}</span>}
        </span>
      </button>
    </li>
  )
}

function Committee() {
  const { t } = useLang()
  const calm = useReducedMotion()
  const { data, error: loadError, reload } = useRemote(loadProposals)
  const { run, busy, error } = useAction()
  const [view, setView] = useState<'abertas' | 'decididas'>('abertas')
  const [current, setCurrent] = useState<number | null>(null)
  /** Votações da rodada: as que esperavam voto quando a pessoa começou. */
  const [round, setRound] = useState<readonly number[]>([])
  const [stamp, setStamp] = useState<VoteChoice | null>(null)
  const [suggesting, setSuggesting] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])

  if (!data) return loadError ? <ErrorNote error={loadError} /> : <Skeleton count={8} className="h-80" grid="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4" />

  const { proposals, needed, paidLeft, suggestionsLeft } = data
  const open = proposals.filter(({ status }) => status === 'aberta')
  const waiting = open.filter(({ choice }) => !choice)
  const shown = view === 'abertas' ? open : proposals.filter(({ status }) => status !== 'aberta')
  const proposal = proposals.find(({ id }) => id === current)
  const place = proposal ? round.indexOf(proposal.id) : -1

  const show = (id: number | null) => {
    window.clearTimeout(timer.current)
    setStamp(null)
    setCurrent(id)
    window.scrollTo({ top: 0 })
  }
  const begin = () => {
    setRound(waiting.map(({ id }) => id))
    setNote(null)
    show(waiting[0]?.id ?? null)
  }
  /** A próxima da rodada, ou de volta à lista. */
  const goOn = () => show(round[place + 1] ?? null)

  const vote = (id: number, choice: VoteChoice) =>
    void run(async () => {
      const { coins } = await act(() => rpc('vote_proposal', { p_proposal: id, p_choice: choice }))
      play(ballot)
      setNote(coins > 0 ? t(COMMITTEE.coins, { count: coins }) : null)
      setStamp(choice)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => (place >= 0 ? goOn() : setStamp(null)), calm ? 0 : STAMP_MS)
      await reload()
    })
  const react = (id: number, sticker: string | null) =>
    void run(async () => {
      await act(() => rpc('react_proposal', { p_proposal: id, p_sticker: sticker }), false)
      await reload()
    })
  const suggest = (person: Candidate) =>
    void run(async () => {
      const { id } = await act(() => rpc('suggest_candidate', { p_candidate: person.id }))
      await reload()
      setSuggesting(false)
      setNote(t(COMMITTEE.suggested, { name: person.name }))
      setRound([])
      show(id)
    })

  const toast = (
    <p role="status" className={note ? 'prize-pop w-fit rounded-xl border-3 border-night bg-energy px-4 py-1 text-lg font-bold text-ink' : 'hidden'}>
      {note}
    </p>
  )
  if (proposal) {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Button tone="plain" onClick={() => show(null)}>
            {t(COMMITTEE.back)}
          </Button>
          {place >= 0 && (
            <>
              <strong className="text-lg tabular-nums">{t(COMMITTEE.progress, { number: place + 1, total: round.length })}</strong>
              <Button tone="plain" disabled={busy} onClick={goOn}>
                {t(COMMITTEE.next)}
              </Button>
            </>
          )}
          {toast}
        </div>
        <ErrorNote error={error} />
        <ProposalView key={proposal.id} proposal={proposal} needed={needed} stamp={stamp} busy={busy} onVote={(choice) => vote(proposal.id, choice)} onReact={(sticker) => react(proposal.id, sticker)} />
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-4">
      <p>{t(COMMITTEE.intro, { count: needed })}</p>
      <div className="grid gap-4 md:grid-cols-2">
        <Panel title={t(waiting.length > 0 ? COMMITTEE.yourTurn : COMMITTEE.allDone, { count: waiting.length })} className="flex flex-col items-start gap-3">
          <p className="text-soft">{t(COMMITTEE.paid, { coins: RULES.voteCoins, count: paidLeft })}</p>
          <Button tone="gold" disabled={waiting.length === 0} onClick={begin} className="mt-auto">
            {t(COMMITTEE.start)}
          </Button>
        </Panel>
        <Panel title={t(COMMITTEE.suggest)} className="flex flex-col items-start gap-3">
          <p className="text-soft">{t(COMMITTEE.suggestLeft, { count: suggestionsLeft })}</p>
          <Button tone="energy" disabled={busy || suggestionsLeft === 0} onClick={() => setSuggesting(true)} className="mt-auto">
            {t(COMMITTEE.suggest)}
          </Button>
        </Panel>
      </div>
      {toast}
      <ErrorNote error={error ?? loadError} />
      <Tabs label={t(COMMITTEE.filter)} value={view} onChange={setView} options={[{ id: 'abertas', label: `${t(COMMITTEE.open)} (${open.length})` }, { id: 'decididas', label: t(COMMITTEE.decided) }]} />
      {shown.length === 0 ? (
        <p className="py-10 text-center text-lg text-soft">{t(view === 'abertas' ? COMMITTEE.emptyOpen : COMMITTEE.emptyDecided)}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {shown.map((entry) => (
            <ProposalCard
              key={entry.id}
              proposal={entry}
              needed={needed}
              onOpen={() => {
                setRound([])
                setNote(null)
                show(entry.id)
              }}
            />
          ))}
        </ul>
      )}
      {suggesting && <SuggestDialog taken={new Set(proposals.filter(({ status }) => status !== 'recusada').map(({ candidate }) => candidate))} busy={busy} error={error} onPick={suggest} onClose={() => setSuggesting(false)} />}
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
