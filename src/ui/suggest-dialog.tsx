'use client'

import { useState } from 'react'
import { ANIMES } from '@/data/animes'
import { CANDIDATES, type Candidate } from '@/data/candidates'
import { RULES } from '@/data/economy'
import type { GameText } from '@/data/text'
import { COMMITTEE } from '@/i18n/committee'
import { useLang } from '@/i18n/use-lang'
import { Dialog, ErrorNote } from './bits'
import { PilotPhoto } from './pilot-photo'
import { animeName } from './proposal-view'
import { Select } from './tabs'

const plain = (text: string) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

interface SuggestDialogProps {
  /** Quem já está em votação ou foi aprovado. */
  readonly taken: ReadonlySet<number>
  readonly busy: boolean
  readonly error: GameText | null
  readonly onPick: (person: Candidate) => void
  readonly onClose: () => void
}

/** Escolha de quem vai para votação, entre os personagens que ainda não estão no jogo. */
export function SuggestDialog({ taken, busy, error, onPick, onClose }: SuggestDialogProps) {
  const { t } = useLang()
  const [anime, setAnime] = useState('0')
  const [text, setText] = useState('')
  const wanted = plain(text.trim())
  const people = CANDIDATES.filter((person) => !taken.has(person.id) && (anime === '0' || String(person.animeId) === anime) && plain(person.name).includes(wanted))
  return (
    <Dialog title={t(COMMITTEE.suggest)} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <p>{t(COMMITTEE.suggestText, { hours: RULES.proposalHours })}</p>
        <div className="flex flex-wrap gap-2">
          <input
            type="search"
            value={text}
            onChange={(event) => setText(event.target.value)}
            aria-label={t(COMMITTEE.search)}
            placeholder={t(COMMITTEE.search)}
            className="min-h-11 min-w-0 flex-[1_1_12rem] rounded-xl border-3 border-night bg-panel px-3 font-semibold text-white placeholder:text-soft"
          />
          <Select label={t(COMMITTEE.anime)} value={anime} onChange={setAnime} options={[{ id: '0', label: t(COMMITTEE.allAnimes) }, ...ANIMES.map(({ id, label }) => ({ id: String(id), label }))]} />
        </div>
        <ErrorNote error={error} />
        {people.length === 0 ? (
          <p className="py-6 text-center text-soft">{t(COMMITTEE.suggestNone)}</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 min-[420px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-5">
            {people.map((person) => (
              <li key={person.id}>
                <button type="button" disabled={busy} onClick={() => onPick(person)} className="flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-xl border-3 border-night bg-night text-left transition-transform hover:-translate-y-1 disabled:opacity-50">
                  <PilotPhoto pilot={{ image: person.image, classId: 'caos' }} className="aspect-[4/5] w-full" />
                  <span className="p-2 leading-tight font-bold">
                    {person.name}
                    <span className="block text-sm font-medium text-soft">{animeName(person.animeId)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Dialog>
  )
}
