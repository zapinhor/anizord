'use client'

import { GAME_NAME } from '@/config'
import { CLASSES } from '@/data/classes'
import { PILOTS, type Pilot } from '@/data/pilots'
import { RARITIES, RARITY_IDS, type RarityId } from '@/data/rarities'
import { LanguageSwitch } from '@/i18n/language-switch'
import { UI } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'

const RARITY_BG: Record<RarityId, string> = {
  lendario: 'bg-[#ffc629]',
  epico: 'bg-[#ff9a6b]',
  raro: 'bg-[#7cc8ff]',
  comum: 'bg-[#cbd5cf]',
}

function PilotCard({ pilot }: { pilot: Pilot }) {
  const { t } = useLang()
  const { label, description } = CLASSES[pilot.classId]
  return (
    <li className="overflow-hidden rounded-lg border-3 border-ink bg-paper text-ink">
      <p className={`flex items-center justify-between px-3 py-1 text-sm font-bold ${RARITY_BG[pilot.rarity]}`}>
        <span>{t(UI.rank, { rank: pilot.rank })}</span>
        <span>{t(UI.cost, { cost: pilot.cost })}</span>
      </p>
      <div className="px-3 pt-2">
        <h3 className="text-xl leading-tight font-bold">{pilot.name}</h3>
        <p>{pilot.animeLabel}</p>
        <p className="font-bold">
          {t(label)}: <span className="font-medium">{t(description)}</span>
        </p>
      </div>
      <a
        href={pilot.siteUrl}
        target="_blank"
        rel="noreferrer"
        className="flex min-h-11 items-center px-3 text-[#9c2413] underline"
      >
        {t(UI.favourites, { count: pilot.favourites })}
      </a>
    </li>
  )
}

/** Tela provisória da etapa 1: confere os dados dos pilotos. */
export default function PilotsPage() {
  const { t } = useLang()
  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl">{GAME_NAME}</h1>
        <LanguageSwitch />
      </header>
      <p className="mt-2 text-lg text-mat-soft">{t(UI.pilotsIntro, { count: PILOTS.length })}</p>
      {RARITY_IDS.map((rarity) => {
        const pilots = PILOTS.filter((pilot) => pilot.rarity === rarity)
        return (
          <section key={rarity} aria-labelledby={`raridade-${rarity}`} className="mt-8">
            <h2 id={`raridade-${rarity}`} className="font-display text-2xl">
              {t(RARITIES[rarity].label)}
            </h2>
            <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {pilots.map((pilot) => (
                <PilotCard key={pilot.id} pilot={pilot} />
              ))}
            </ul>
          </section>
        )
      })}
      <footer className="mt-10 border-t-2 border-white/40 pt-4 text-mat-soft">
        {t(UI.fanProject)}{' '}
        <a href="https://anilist.co" target="_blank" rel="noreferrer" className="text-signal underline">
          AniList
        </a>
        .
      </footer>
    </main>
  )
}
