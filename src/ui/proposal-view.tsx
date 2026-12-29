'use client'

import { ANIMES } from '@/data/animes'
import { CANDIDATES, type Candidate } from '@/data/candidates'
import { isSticker, STICKER_IDS } from '@/data/stickers'
import { COMMITTEE } from '@/i18n/committee'
import { useLang } from '@/i18n/use-lang'
import type { Proposal, VoteChoice } from '@/net/types'
import { Button } from './button'
import { PilotPhoto } from './pilot-photo'
import { PlayerName } from './player-name'
import { StickerArt, StickerPicker } from './sticker'
import { duration, useServerNow } from './time'

const BY_ID = new Map(CANDIDATES.map((person) => [person.id, person]))
export const personOf = ({ candidate }: Proposal): Candidate | undefined => BY_ID.get(candidate)
export const animeName = (id: number) => ANIMES.find((anime) => anime.id === id)?.label ?? ''

export const YES = '#53ffdf'
export const NO = '#ff9d85'
const CHOICES = [
  { id: 'sim', label: COMMITTEE.yes, tone: 'energy' },
  { id: 'nao', label: COMMITTEE.no, tone: 'flame' },
  { id: 'abster', label: COMMITTEE.abstain, tone: 'plain' },
] as const satisfies readonly { id: VoteChoice; label: unknown; tone: string }[]

function Count({ label, count, needed, color }: { label: string; count: number; needed: number; color: string }) {
  const { t } = useLang()
  return (
    <div className="flex flex-col gap-1">
      <p className="flex justify-between gap-3 text-lg">
        <strong>{label}</strong>
        <span className="font-bold tabular-nums">{t(COMMITTEE.of, { count, needed })}</span>
      </p>
      <span aria-hidden="true" className="block h-4 overflow-hidden rounded-full border-2 border-night bg-night">
        <span className="block h-full origin-left rounded-full transition-transform duration-700" style={{ background: color, transform: `scaleX(${Math.min(1, count / needed)})` }} />
      </span>
    </div>
  )
}

/** Quem mais tem cartas daquele anime: o voto dessas pessoas vale o dobro. */
function Seats({ seats, anime }: { seats: Proposal['seats']; anime: string }) {
  const { t } = useLang()
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-display text-2xl leading-tight">{t(COMMITTEE.table)}</h3>
      <p className="text-soft">{t(seats.length > 0 ? COMMITTEE.tableText : COMMITTEE.tableEmpty, { anime })}</p>
      <ul className="flex flex-wrap gap-2">
        {seats.map(({ name, look, mine, voted }) => (
          <li key={name} className={`flex min-h-11 items-center gap-2 rounded-xl border-3 border-night bg-night px-3 ${mine ? 'outline-2 outline-energy' : ''}`}>
            <span aria-hidden="true" className={`size-3.5 rounded-full border-2 border-soft ${voted ? 'bg-energy' : ''}`} />
            <PlayerName name={name} look={look} />
            {mine && <span className="text-soft">({t(COMMITTEE.you)})</span>}
            <span className="sr-only">{t(voted ? COMMITTEE.voted : COMMITTEE.notVoted)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

interface ProposalViewProps {
  readonly proposal: Proposal
  readonly needed: number
  /** Voto que acabou de cair, para o carimbo. */
  readonly stamp: VoteChoice | null
  readonly busy: boolean
  readonly onVote: (choice: VoteChoice) => void
  readonly onReact: (sticker: string | null) => void
}

/** Uma votação aberta na tela: quem é, como está a conta, a mesa e os botões. */
export function ProposalView({ proposal, needed, stamp, busy, onVote, onReact }: ProposalViewProps) {
  const { t } = useLang()
  const now = useServerNow()
  const person = personOf(proposal)
  if (!person) return null
  const { status, choice, reactions, reaction } = proposal
  const open = status === 'aberta' && proposal.closesAt > now
  const anime = animeName(person.animeId)
  const seen = STICKER_IDS.flatMap((id) => (reactions[id] ? [{ id, count: reactions[id] }] : []))
  return (
    <article className="hero-in panel grid gap-5 p-4 sm:p-6 md:grid-cols-[16rem_minmax(0,1fr)] md:gap-8">
      <div className="relative mx-auto w-48 md:w-full">
        <PilotPhoto pilot={{ image: person.image, classId: 'caos' }} className="aspect-[4/5] w-full rounded-2xl border-3 border-night" />
        {stamp && (
          <span aria-hidden="true" className="scene-stamp scene-word absolute inset-x-0 top-1/3 text-center font-display text-7xl" style={{ color: stamp === 'sim' ? YES : stamp === 'nao' ? NO : '#fff0d2' }}>
            {t(COMMITTEE[stamp])}
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-5">
        <header>
          <h2 className="font-display text-4xl leading-none sm:text-5xl">{person.name}</h2>
          <p className="mt-1 text-lg">
            {anime}. <span className="text-soft">{t(COMMITTEE.by, { name: proposal.author })}.</span>
          </p>
          <p className={`font-bold tabular-nums ${status === 'recusada' ? 'text-alert' : 'text-gold'}`}>{status === 'aberta' ? t(COMMITTEE.closes, { time: duration(proposal.closesAt - now) }) : `${t(COMMITTEE[status])}. ${status === 'aprovada' ? t(COMMITTEE.queued) : ''}`}</p>
        </header>
        <div className="flex flex-col gap-3">
          <Count label={t(COMMITTEE.yesCount)} count={proposal.yes} needed={needed} color={YES} />
          <Count label={t(COMMITTEE.noCount)} count={proposal.no} needed={needed} color={NO} />
          <p className="text-soft tabular-nums">{t(COMMITTEE.abstainCount, { count: proposal.abstain })}</p>
        </div>
        {open && (
          <div className="flex flex-col gap-2">
            <div className="grid max-w-xl grid-cols-3 gap-2 sm:gap-3">
              {CHOICES.map(({ id, label, tone }) => (
                <Button key={id} tone={tone} disabled={busy} aria-pressed={choice === id} onClick={() => onVote(id)} className={`px-2 ${choice === id ? 'outline-4 outline-offset-2 outline-cream' : ''}`}>
                  {t(label)}
                </Button>
              ))}
            </div>
            {choice && (
              <p>
                <strong>{t(COMMITTEE.mine, { choice: t(CHOICES.find(({ id }) => id === choice)?.label ?? COMMITTEE.abstain) })}.</strong> <span className="text-soft">{t(COMMITTEE.change)}</span>
              </p>
            )}
          </div>
        )}
        <Seats seats={proposal.seats} anime={anime} />
        <section className="flex min-w-0 flex-col gap-1">
          <h3 className="font-semibold text-soft">{t(COMMITTEE.stickers)}</h3>
          {seen.length > 0 && (
            <ul className="flex flex-wrap gap-3">
              {seen.map(({ id, count }) => (
                <li key={id} className="flex items-center gap-1 font-bold tabular-nums">
                  <StickerArt id={id} className="w-16" /> {count}
                </li>
              ))}
            </ul>
          )}
          {open && <StickerPicker value={isSticker(reaction) ? reaction : null} disabled={busy} onPick={onReact} />}
        </section>
      </div>
    </article>
  )
}
