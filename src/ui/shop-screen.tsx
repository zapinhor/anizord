'use client'

import { useState, type ReactNode } from 'react'
import { RULES } from '@/data/economy'
import { PART_PACKS, PILOT_PACKS, partWeights, pilotsOfPack, type PartPack, type PilotPack } from '@/data/packs'
import { COLLECTION, SHOP } from '@/i18n/collection'
import { NAV } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { Drawn, GameState } from '@/net/types'
import { act } from '@/state/session'
import { CoinIcon, ErrorNote } from './bits'
import { Button } from './button'
import { PartOdds, PilotOdds } from './odds-dialog'
import { openingOf, type Opening } from './opening'
import { OpeningScene } from './opening-scene'
import { PackArt, partPackLook, pilotPackLook, type PackLook } from './pack-art'
import { Screen } from './screen'
import { Tabs } from './tabs'
import { useAction } from './use-action'

/** Um pacote ou caixa à venda, já com tudo que a vitrine mostra. */
interface Offer {
  readonly id: string
  readonly title: string
  readonly text: string
  readonly note: string
  readonly price: number
  readonly look: PackLook
  readonly refs: readonly string[]
  readonly open: () => Promise<Drawn>
  readonly odds: (onClose: () => void) => ReactNode
}

function PriceButton({ price, coins, busy, label, onClick }: { price: number; coins: number; busy: boolean; label: string; onClick: () => void }) {
  const { t } = useLang()
  const short = price - coins
  return (
    <Button tone="gold" disabled={busy || short > 0} onClick={onClick} className="w-full">
      {short > 0 ? (
        t(SHOP.short, { count: short })
      ) : (
        <>
          {label} <CoinIcon /> {price}
        </>
      )}
    </Button>
  )
}

interface ShelfProps {
  readonly offers: readonly Offer[]
  readonly game: GameState
  readonly busy: boolean
  readonly buy: (offer: Offer) => void
}

/** O primeiro da lista vai em destaque; os outros, em grade. */
function Shelf({ offers, game, busy, buy }: ShelfProps) {
  const { t } = useLang()
  const [odds, setOdds] = useState<Offer | null>(null)
  const owned = new Set(game.items.map(({ ref }) => ref))
  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {offers.map((offer, index) => {
          const main = index === 0
          return (
            <li key={offer.id} className={`panel group flex gap-3 p-3 sm:p-4 ${main ? 'col-span-full items-center sm:gap-8' : 'flex-col'}`}>
              <button
                type="button"
                aria-label={`${t(SHOP.odds)}: ${offer.title}`}
                onClick={() => setOdds(offer)}
                className={`cursor-pointer transition-transform duration-200 group-hover:-translate-y-1 group-hover:-rotate-2 ${main ? 'w-36 shrink-0 sm:w-56' : 'mx-auto w-full max-w-44'}`}
              >
                <PackArt look={offer.look} />
              </button>
              <div className={`flex min-w-0 flex-1 flex-col gap-2 ${main ? 'max-w-md' : ''}`}>
                <h2 className={`font-display leading-tight ${main ? 'text-3xl sm:text-5xl' : 'sr-only'}`}>{offer.title}</h2>
                <p className="leading-snug">{offer.text}</p>
                {main && <p className="text-soft">{offer.note}</p>}
                <p className="font-bold text-soft tabular-nums">{t(COLLECTION.owned, { count: offer.refs.filter((ref) => owned.has(ref)).length, total: offer.refs.length })}</p>
                <div className="mt-auto flex flex-col">
                  <PriceButton price={offer.price} coins={game.player.coins} busy={busy} label={t(SHOP.open)} onClick={() => buy(offer)} />
                  <button type="button" onClick={() => setOdds(offer)} className="min-h-11 cursor-pointer font-bold text-gold underline underline-offset-4">
                    {t(SHOP.odds)}
                  </button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      {odds?.odds(() => setOdds(null))}
    </>
  )
}

function useOffers(game: GameState) {
  const { t } = useLang()
  const pilotOffer = (pack: PilotPack): Offer => ({
    id: pack.id,
    title: t(pack.label),
    text: t(pack.text),
    note: t(SHOP.packNote, { count: RULES.cardsPerPack }),
    price: pack.id === 'geral' ? RULES.pilotPackPrice : RULES.powerPackPrice,
    look: pilotPackLook(pack),
    refs: pilotsOfPack(pack.id).map(({ id }) => String(id)),
    open: () => rpc('open_pilot_pack', { p_pack: pack.id }),
    odds: (onClose) => <PilotOdds pack={pack} items={game.items} onClose={onClose} />,
  })
  const partOffer = (pack: PartPack): Offer => ({
    id: pack.id,
    title: t(pack.label),
    text: t(pack.text),
    note: t(SHOP.boxNote, { count: RULES.cardsPerPack }),
    price: pack.id === 'geral' ? RULES.partPackPrice : RULES.statPackPrice,
    look: partPackLook(pack),
    refs: partWeights(pack).map(({ ref }) => ref),
    open: () => rpc('open_part_pack', { p_pack: pack.id }),
    odds: (onClose) => <PartOdds pack={pack} items={game.items} onClose={onClose} />,
  })
  return { pilotos: PILOT_PACKS.map(pilotOffer), pecas: PART_PACKS.map(partOffer) }
}

function Shop({ game }: { game: GameState }) {
  const { t } = useLang()
  const { run, busy, error } = useAction()
  const [view, setView] = useState<'pilotos' | 'pecas'>('pilotos')
  const [result, setResult] = useState<{ offer: Offer; opening: Opening; round: number } | null>(null)
  const offers = useOffers(game)

  const buy = (offer: Offer) => {
    const before = game.items
    void run(async () => {
      const { items } = await act(offer.open)
      setResult((last) => ({ offer, opening: openingOf(items, before), round: (last?.round ?? 0) + 1 }))
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <Tabs
        label={t(NAV.shop)}
        value={view}
        onChange={setView}
        options={[
          { id: 'pilotos', label: t(SHOP.packs) },
          { id: 'pecas', label: t(SHOP.boxes) },
        ]}
      />
      <ErrorNote error={error} />
      <Shelf key={view} offers={offers[view]} game={game} busy={busy} buy={buy} />
      {result && (
        <OpeningScene key={result.round} title={result.offer.title} wrapped={{ look: result.offer.look }} opening={result.opening} onClose={() => setResult(null)}>
          <ErrorNote error={error} />
          <div className="min-w-56">
            <PriceButton price={result.offer.price} coins={game.player.coins} busy={busy} label={t(SHOP.openAgain)} onClick={() => buy(result.offer)} />
          </div>
        </OpeningScene>
      )}
    </div>
  )
}

export function ShopScreen() {
  const { t } = useLang()
  return (
    <Screen title={t(NAV.shop)} account>
      {({ game }) => <Shop game={game} />}
    </Screen>
  )
}
