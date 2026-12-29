'use client'

import { useState, type ReactNode } from 'react'
import { RULES } from '@/data/economy'
import { CYCLE_PACK, PART_PACKS, PILOT_PACKS, WEAPON_PACKS, partWeights, pilotsOfPack, weaponsOfPack, type PackRef, type PartPack, type PilotPack, type WeaponPack } from '@/data/packs'
import { COLLECTION, SHOP } from '@/i18n/collection'
import { useLang } from '@/i18n/use-lang'
import type { GameState, Item } from '@/net/types'
import { packKey, stockOf } from '@/state/stock'
import { CoinIcon } from './bits'
import { Button } from './button'
import { PartOdds, PilotOdds, WeaponOdds } from './odds-dialog'
import { cycleBoxLook, PackArt, partPackLook, universeLook, weaponPackLook, type PackLook } from './pack-art'

/** Um universo ou caixa à venda, já com tudo que a vitrine mostra. */
export interface Offer {
  readonly ref: PackRef
  readonly look: PackLook
  readonly info: PilotPack | PartPack | WeaponPack
  readonly price: number
  /** O que pode sair. */
  readonly refs: readonly string[]
  readonly odds: (items: readonly Item[], onClose: () => void) => ReactNode
}

const universeOffer = (pack: PilotPack): Offer => ({
  ref: { kind: 'piloto', pack: pack.id },
  look: universeLook(pack),
  info: pack,
  price: pack.id === 'geral' ? RULES.pilotPackPrice : RULES.powerPackPrice,
  refs: pilotsOfPack(pack.id).map(({ id }) => String(id)),
  odds: (items, onClose) => <PilotOdds pack={pack} items={items} onClose={onClose} />,
})

const boxOffer = (pack: PartPack): Offer => ({
  ref: { kind: 'peca', pack: pack.id },
  look: partPackLook(pack),
  info: pack,
  price: pack.id === 'geral' ? RULES.partPackPrice : RULES.statPackPrice,
  refs: partWeights(pack).map(({ ref }) => ref),
  odds: (items, onClose) => <PartOdds pack={pack} items={items} onClose={onClose} />,
})

const weaponOffer = (pack: WeaponPack): Offer => ({
  ref: { kind: 'arma', pack: pack.id },
  look: weaponPackLook(pack),
  info: pack,
  price: pack.id === 'geral' ? RULES.weaponPackPrice : RULES.mountPackPrice,
  refs: weaponsOfPack(pack.id),
  odds: (items, onClose) => <WeaponOdds pack={pack} items={items} onClose={onClose} />,
})

const NOTES = { piloto: SHOP.universeNote, peca: SHOP.boxNote, arma: SHOP.weaponNote, ciclo: SHOP.boxNote } as const

export const OFFERS = { pilotos: PILOT_PACKS.map(universeOffer), pecas: PART_PACKS.map(boxOffer), armas: WEAPON_PACKS.map(weaponOffer) } as const
const LOOKS = new Map<string, PackLook>([['ciclo:geral', cycleBoxLook(CYCLE_PACK.label)], ...Object.values(OFFERS).flat().map(({ ref, look }) => [packKey(ref), look] as const)])

export function lookOf(ref: PackRef): PackLook {
  const look = LOOKS.get(packKey(ref))
  if (!look) throw new Error(`Pacote desconhecido: ${packKey(ref)}`)
  return look
}

const clamp = (value: number) => Math.min(RULES.maxPacksPerBuy, Math.max(1, Math.floor(value) || 1))
const STEP = 'min-h-11 min-w-11 cursor-pointer rounded-lg bg-ink text-2xl leading-none font-bold disabled:cursor-not-allowed disabled:opacity-45'

function Amount({ value, name, onChange }: { value: number; name: string; onChange: (value: number) => void }) {
  const { t } = useLang()
  // Enquanto digita, o campo pode ficar vazio.
  const [text, setText] = useState<string | null>(null)
  const change = (next: number) => {
    setText(null)
    onChange(clamp(next))
  }
  return (
    <div className="flex items-center justify-between gap-1 rounded-xl border-3 border-night bg-night">
      <button type="button" aria-label={t(SHOP.less, { name })} disabled={value <= 1} onClick={() => change(value - 1)} className={STEP}>
        −
      </button>
      <input
        type="text"
        inputMode="numeric"
        aria-label={t(SHOP.amount, { name })}
        value={text ?? String(value)}
        onChange={({ target }) => {
          const digits = target.value.replace(/\D/g, '').slice(0, 3)
          setText(digits)
          onChange(clamp(Number(digits)))
        }}
        onFocus={({ target }) => target.select()}
        onBlur={() => setText(null)}
        className="w-full min-w-0 bg-transparent text-center text-xl font-bold tabular-nums"
      />
      <button type="button" aria-label={t(SHOP.more, { name })} disabled={value >= RULES.maxPacksPerBuy} onClick={() => change(value + 1)} className={STEP}>
        +
      </button>
    </div>
  )
}

interface OfferCardProps {
  readonly offer: Offer
  readonly game: GameState
  readonly owned: ReadonlySet<string>
  readonly main: boolean
  readonly busy: boolean
  readonly buy: (offer: Offer, count: number) => Promise<boolean>
  readonly showOdds: () => void
}

function OfferCard({ offer, game, owned, main, busy, buy, showOdds }: OfferCardProps) {
  const { t, lang } = useLang()
  const [count, setCount] = useState(1)
  const { info, look, price, ref, refs } = offer
  const name = t(info.label)
  const total = price * count
  const short = total - game.player.coins
  const kept = stockOf(game.packs, ref)
  return (
    <li className={`panel group flex gap-3 p-3 sm:p-4 ${main ? 'col-span-full items-center sm:gap-8' : 'flex-col'}`}>
      <button
        type="button"
        aria-label={`${t(SHOP.odds)}: ${name}`}
        onClick={showOdds}
        className={`relative cursor-pointer transition-transform duration-200 group-hover:-translate-y-1 group-hover:-rotate-2 ${main ? 'w-36 shrink-0 sm:w-56' : 'mx-auto w-full max-w-48'}`}
      >
        <PackArt look={look} />
        {kept > 0 && (
          <span className="absolute -top-2 -right-2 z-50 rounded-full border-3 border-ink bg-energy px-2 text-lg font-bold text-ink tabular-nums">
            <span aria-hidden="true">×{kept}</span>
            <span className="sr-only">{t(SHOP.kept, { count: kept })}</span>
          </span>
        )}
      </button>
      <div className={`flex min-w-0 flex-1 flex-col gap-2 ${main ? 'max-w-md' : ''}`}>
        <h2 className={`font-display leading-tight ${main ? 'text-3xl sm:text-5xl' : 'sr-only'}`}>{name}</h2>
        <p className="leading-snug">{t(info.text)}</p>
        {main && <p className="text-soft">{t(NOTES[ref.kind], { count: RULES.cardsPerPack })}</p>}
        <p className="font-bold text-soft tabular-nums">{t(COLLECTION.owned, { count: refs.filter((item) => owned.has(item)).length, total: refs.length })}</p>
        <div className="mt-auto flex flex-col gap-2">
          <Amount value={count} name={name} onChange={setCount} />
          <Button tone="gold" disabled={busy || short > 0} onClick={() => void buy(offer, count).then((done) => done && setCount(1))} className="w-full flex-wrap gap-x-1.5 gap-y-0 px-2">
            {short > 0 ? (
              t(SHOP.short, { count: short.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en') })
            ) : (
              <>
                {t(SHOP.buy)} <CoinIcon /> {total.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en')}
              </>
            )}
          </Button>
          <button type="button" onClick={showOdds} className="-mt-1 min-h-11 cursor-pointer font-bold text-gold underline underline-offset-4">
            {t(SHOP.odds)}
          </button>
        </div>
      </div>
    </li>
  )
}

/** O primeiro da lista vai em destaque; os outros, em grade. */
export function Shelf({ offers, game, busy, buy }: Pick<OfferCardProps, 'game' | 'busy' | 'buy'> & { readonly offers: readonly Offer[] }) {
  const [odds, setOdds] = useState<Offer | null>(null)
  const owned = new Set(game.items.map(({ ref }) => ref))
  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        {offers.map((offer, index) => (
          <OfferCard key={packKey(offer.ref)} offer={offer} game={game} owned={owned} main={index === 0} busy={busy} buy={buy} showOdds={() => setOdds(offer)} />
        ))}
      </ul>
      {odds?.odds(game.items, () => setOdds(null))}
    </>
  )
}
