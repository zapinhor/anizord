'use client'

import { useState, type ReactNode } from 'react'
import { ANIMES } from '@/data/animes'
import { drawOdds, RULES, UNIVERSE_COUNT } from '@/data/economy'
import { PILOTS } from '@/data/pilots'
import { RARITIES } from '@/data/rarities'
import { SET_IDS, SETS, type SetId } from '@/data/sets'
import { SLOT_IDS } from '@/data/slots'
import { COLLECTION, SHOP } from '@/i18n/collection'
import { NAV } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { Drawn, GameState, Item } from '@/net/types'
import { wholeSet, type SetBySlot } from '@/render/svg'
import { act } from '@/state/session'
import { CoinIcon, ErrorNote } from './bits'
import { Button } from './button'
import { ClassBadge, ClassIcon } from './class-icon'
import { percentOf } from './item-details'
import { openingOf, Reveal, type Opening } from './reveal'
import { RobotArt } from './robot-art'
import { Screen } from './screen'
import { Tabs } from './tabs'
import { useAction } from './use-action'

interface Purchase {
  readonly title: string
  readonly price: number
  readonly open: () => Promise<Drawn>
}

type Buy = (purchase: Purchase) => void

const MIXED: SetBySlot = { cabeca: 'farol', tronco: 'socorro', bracoDireito: 'curinga', bracoEsquerdo: 'campanario', pernas: 'espectro' }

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

function UniverseOdds({ animeId, items }: { animeId: number; items: readonly Item[] }) {
  const { t } = useLang()
  const pilots = PILOTS.filter((pilot) => pilot.animeId === animeId)
  const odds = drawOdds(pilots)
  const owned = new Set(items.map(({ ref }) => ref))
  return (
    <details>
      <summary className="flex min-h-11 cursor-pointer items-center font-bold text-gold underline underline-offset-4">{t(SHOP.odds)}</summary>
      <p className="text-soft">{UNIVERSE_COUNT.map((option) => t(SHOP.oddsCount, option)).join('. ')}.</p>
      <p className="mt-2">{t(SHOP.oddsNote)}</p>
      <ul>
        {pilots.map((pilot) => (
          <li key={pilot.id} className="flex items-center gap-2 border-t-2 border-night py-1.5">
            <ClassIcon id={pilot.classId} className={`size-5 ${owned.has(String(pilot.id)) ? 'text-energy' : 'text-line'}`} />
            <span className="flex-1 leading-tight">
              {pilot.name} <span className="text-soft">{t(RARITIES[pilot.rarity].label)}</span>
            </span>
            <span className="font-bold tabular-nums">{percentOf(odds.get(pilot.id) ?? 0)}%</span>
          </li>
        ))}
      </ul>
    </details>
  )
}

function Universes({ game, busy, buy }: { game: GameState; busy: boolean; buy: Buy }) {
  const { t } = useLang()
  return (
    <ul className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {ANIMES.map(({ id, label }) => {
        const pilots = PILOTS.filter(({ animeId }) => animeId === id)
        const count = pilots.filter((pilot) => game.items.some(({ ref }) => ref === String(pilot.id))).length
        return (
          <li key={id} className="panel overflow-hidden">
            <div className="halftone flex justify-center gap-2 px-3 py-6 text-ink">
              {pilots.map((pilot) => (
                <ClassBadge key={pilot.id} id={pilot.classId} className="size-12" />
              ))}
            </div>
            <div className="flex flex-col gap-3 p-4">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-display text-2xl leading-tight">{label}</h2>
                <span className="font-bold text-soft tabular-nums">{t(COLLECTION.owned, { count, total: pilots.length })}</span>
              </div>
              <PriceButton
                price={RULES.universePrice}
                coins={game.player.coins}
                busy={busy}
                label={t(SHOP.open)}
                onClick={() => buy({ title: label, price: RULES.universePrice, open: () => rpc('open_universe', { p_anime: id }) })}
              />
              <UniverseOdds animeId={id} items={game.items} />
            </div>
          </li>
        )
      })}
    </ul>
  )
}

function BoxCard({ title, text, sets, footer, children }: { title: string; text: string; sets: SetBySlot; footer?: string; children: ReactNode }) {
  return (
    <li className="panel flex flex-col overflow-hidden">
      <div className="halftone flex justify-center">
        <RobotArt sets={sets} label="" className="w-44" />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h2 className="font-display text-2xl leading-tight">{title}</h2>
        <p>{text}</p>
        {footer && <p className="text-soft">{footer}</p>}
        <div className="mt-auto pt-1">{children}</div>
      </div>
    </li>
  )
}

function Boxes({ game, busy, buy }: { game: GameState; busy: boolean; buy: Buy }) {
  const { t } = useLang()
  const boxButton = (set: SetId | null, title: string) => {
    const price = set ? RULES.setBoxPrice : RULES.mixedBoxPrice
    return <PriceButton price={price} coins={game.player.coins} busy={busy} label={t(SHOP.open)} onClick={() => buy({ title, price, open: () => rpc('open_box', { p_set: set }) })} />
  }
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <BoxCard title={t(SHOP.mixedBox)} text={t(SHOP.mixedBoxText)} sets={MIXED}>
        {boxButton(null, t(SHOP.mixedBox))}
      </BoxCard>
      {SET_IDS.map((set) => {
        const title = t(SHOP.setBox, { name: t(SETS[set].label) })
        const count = SLOT_IDS.filter((slot) => game.items.some(({ ref }) => ref === `${set}:${slot}`)).length
        return (
          <BoxCard key={set} title={title} text={t(SHOP.setBoxText)} footer={`${t(COLLECTION.owned, { count, total: SLOT_IDS.length })}. ${t(SETS[set].lore)}`} sets={wholeSet(set)}>
            {boxButton(set, title)}
          </BoxCard>
        )
      })}
    </ul>
  )
}

function Shop({ game }: { game: GameState }) {
  const { t } = useLang()
  const { run, busy, error } = useAction()
  const [view, setView] = useState<'universos' | 'caixas'>('universos')
  const [result, setResult] = useState<{ purchase: Purchase; opening: Opening; round: number } | null>(null)

  const buy: Buy = (purchase) => {
    const before = game.items
    void run(async () => {
      const { items } = await act(purchase.open)
      setResult((last) => ({ purchase, opening: openingOf(items, before), round: (last?.round ?? 0) + 1 }))
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <Tabs
        label={t(NAV.shop)}
        value={view}
        onChange={setView}
        options={[
          { id: 'universos', label: t(SHOP.universes) },
          { id: 'caixas', label: t(SHOP.boxes) },
        ]}
      />
      <p className="text-lg">{t(view === 'universos' ? SHOP.universeNote : SHOP.boxNote)}</p>
      <ErrorNote error={error} />
      {view === 'universos' ? <Universes game={game} busy={busy} buy={buy} /> : <Boxes game={game} busy={busy} buy={buy} />}
      {result && (
        <Reveal key={result.round} title={`${t(SHOP.cameOut)}: ${result.purchase.title}`} opening={result.opening} onClose={() => setResult(null)}>
          <div className="min-w-56">
            <PriceButton price={result.purchase.price} coins={game.player.coins} busy={busy} label={t(SHOP.openAgain)} onClick={() => buy(result.purchase)} />
          </div>
        </Reveal>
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
