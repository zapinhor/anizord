'use client'

import { UPDATES } from '@/data/updates'
import { NAV } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'

/** "29 de dezembro de 2026". O dia é o mesmo em qualquer fuso. */
export function useDay(): (date: string) => string {
  const { lang } = useLang()
  return (date) => new Date(`${date}T12:00:00Z`).toLocaleDateString(lang === 'pt' ? 'pt-BR' : 'en', { dateStyle: 'long', timeZone: 'UTC' })
}

export function UpdatesScreen() {
  const { t } = useLang()
  const day = useDay()
  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <h1 className="font-display text-3xl leading-tight sm:text-4xl">{t(NAV.updates)}</h1>
      {UPDATES.map(({ date, title, notes }) => (
        <article key={title.pt} className="panel p-4 sm:p-5">
          <time dateTime={date} className="font-semibold text-gold">
            {day(date)}
          </time>
          <h2 className="font-display text-3xl leading-tight">{t(title)}</h2>
          <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 text-lg leading-snug marker:text-energy">
            {notes.map((note) => (
              <li key={note.pt}>{t(note)}</li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  )
}
