'use client'

import { BATTLE, SHRINK, SYNC } from '@/data/balance'
import { CUP } from '@/data/cup'
import { RULES } from '@/data/economy'
import { MATCH_BONUS } from '@/data/levels'
import { OPPONENTS } from '@/data/opponents'
import { LOAD, WEAPON_AFFINITY, WEAPON_IDS, WEAPON_MATCH } from '@/data/weapons'
import { GUIDE, GUIDE_INTRO, type GuideId } from '@/i18n/guide'
import { NAV } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { LinkButton } from './button'
import { GuideArt } from './guide-art'
import { percentOf } from './fact'

const syncOf = (pilots: number) => percentOf(SYNC.tiers.find((tier) => tier.pilots === pilots)?.bonus ?? 0)

/** Números dos textos, lidos das regras para a página nunca ficar desatualizada. */
const VALUES: Partial<Readonly<Record<GuideId, Readonly<Record<string, number>>>>> = {
  ciclo: { hours: RULES.cycleSeconds / 3600, cycles: RULES.maxCycles },
  caixa: { cards: RULES.cardsPerPack },
  loja: { cards: RULES.cardsPerPack, open: RULES.packsPerOpening },
  armas: { count: WEAPON_IDS.length },
  carga: { base: LOAD.base, level: LOAD.perLevel },
  combina: { match: percentOf(WEAPON_MATCH), torso: percentOf(WEAPON_AFFINITY) },
  poder: { power: percentOf(MATCH_BONUS.power), slot: percentOf(MATCH_BONUS.slot) },
  sincronia: { two: syncOf(2), three: syncOf(3), five: syncOf(5) },
  album: { set: RULES.setBonus, universe: RULES.universeBonus },
  luta: { press: SHRINK.startSeconds, max: BATTLE.maxSeconds },
  campanha: { stages: OPPONENTS.length },
  ranking: { paid: RULES.paidFightsPerCycle, wins: RULES.winsPerPilot },
  serie: { skip: RULES.skipPrice, goal: RULES.winsPerCrown },
  defesa: { coins: RULES.defenseCoins, limit: RULES.paidDefensesPerCycle },
  campeonato: { leagues: CUP.length, runs: RULES.cupRunsPerDay },
  palpite: { step: RULES.tuneStep, max: RULES.maxTune },
  kits: { step: RULES.kitStep, max: RULES.maxTune },
  prestigio: { points: RULES.prestigePoints, rival: RULES.prestigeRival },
  troca: { side: RULES.maxItemsPerSide, hours: RULES.offerHours },
  leilao: { fee: RULES.auctionFeePercent },
  perfil: { showcase: RULES.showcaseSize },
  posto: { rest: RULES.postRestHours },
  roleta: { price: RULES.wheelPrice, pity: RULES.pityPacks },
  par: { foil: RULES.shinyFusePercent },
  comite: { coins: RULES.voteCoins, votes: RULES.proposalVotes },
}

const ORDER = GUIDE.flatMap(({ cards }) => cards.map(({ id }) => id))

export function GuideScreen() {
  const { t } = useLang()
  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="font-display text-3xl leading-tight sm:text-4xl">{t(NAV.guide)}</h1>
        <p className="mt-1 text-lg">{t(GUIDE_INTRO)}</p>
      </header>
      {GUIDE.map(({ title, cards }) => (
        <section key={title.pt} className="flex flex-col gap-3">
          <h2 className="font-display text-3xl leading-tight">{t(title)}</h2>
          <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map(({ id, title: name, text }) => {
              const number = ORDER.indexOf(id) + 1
              return (
                <li key={id} className="panel overflow-hidden">
                  <GuideArt id={id} />
                  <div className="flex flex-col gap-2 p-4">
                    <h3 className="flex items-start gap-2 text-xl leading-tight font-bold">
                      <span className="flex h-6 min-w-7 items-center justify-center rounded-md bg-gold px-1.5 font-display text-base text-ink">{number}</span>
                      {t(name, VALUES[id])}
                    </h3>
                    <p className="text-cream">{t(text, VALUES[id])}</p>
                  </div>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
      <LinkButton href="/" tone="gold" className="self-start">
        {t(NAV.home)}
      </LinkButton>
    </div>
  )
}
