import { GAME_NAME } from '@/config'
import { CLASSES } from '@/data/classes'
import { PILOTS, type Pilot } from '@/data/pilots'
import { RARITIES, RARITY_IDS, type RarityId } from '@/data/rarities'

const RARITY_BG: Record<RarityId, string> = {
  lendario: 'bg-[#ffc629]',
  epico: 'bg-[#ff9a6b]',
  raro: 'bg-[#7cc8ff]',
  comum: 'bg-[#cbd5cf]',
}

const numberFormat = new Intl.NumberFormat('pt-BR')

function PilotCard({ pilot }: { pilot: Pilot }) {
  return (
    <li className="overflow-hidden rounded-lg border-3 border-ink bg-paper text-ink">
      <p className={`flex items-center justify-between px-3 py-1 text-sm font-bold ${RARITY_BG[pilot.rarity]}`}>
        <span>nº {pilot.rank}</span>
        <span>custo {pilot.cost}</span>
      </p>
      <div className="px-3 pt-2">
        <h3 className="text-xl leading-tight font-bold">{pilot.name}</h3>
        <p>{pilot.animeLabel}</p>
        <p className="font-bold">
          {CLASSES[pilot.classId].label}: <span className="font-medium">{CLASSES[pilot.classId].description}</span>
        </p>
      </div>
      <a
        href={pilot.siteUrl}
        target="_blank"
        rel="noreferrer"
        className="flex min-h-11 items-center px-3 text-[#9c2413] underline"
      >
        {numberFormat.format(pilot.favourites)} favoritos no AniList
      </a>
    </li>
  )
}

/** Tela provisória da etapa 1: confere os dados dos pilotos. */
export default function PilotsPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <h1 className="font-display text-4xl">{GAME_NAME}</h1>
      <p className="mt-2 text-lg text-mat-soft">
        {PILOTS.length} pilotos, ordenados pelos favoritos no AniList.
      </p>
      {RARITY_IDS.map((rarity) => {
        const pilots = PILOTS.filter((pilot) => pilot.rarity === rarity)
        return (
          <section key={rarity} aria-labelledby={`raridade-${rarity}`} className="mt-8">
            <h2 id={`raridade-${rarity}`} className="font-display text-2xl">
              {RARITIES[rarity].label}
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
        Projeto de fã, sem ligação com os donos das obras. Dados do{' '}
        <a href="https://anilist.co" target="_blank" rel="noreferrer" className="text-signal underline">
          AniList
        </a>
        .
      </footer>
    </main>
  )
}
