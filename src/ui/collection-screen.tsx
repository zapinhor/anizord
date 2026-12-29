'use client'

import { useMemo, useState } from 'react'
import { PILOTS } from '@/data/pilots'
import { SET_IDS } from '@/data/sets'
import { SLOT_IDS } from '@/data/slots'
import { COLLECTION } from '@/i18n/collection'
import { FILTERS } from '@/i18n/filters'
import { NAV } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import type { CardKind, CardRef, GameState } from '@/net/types'
import { filterItems, NO_FILTERS, sortStacks, type CardFilters } from '@/state/filters'
import { knownOf, stacksOf } from '@/state/items'
import { SetList, UniverseList } from './albums'
import { Button } from './button'
import { CardFilterBar } from './card-filters'
import { ITEM_GRID, ItemCard } from './item-card'
import { ItemDetails } from './item-details'
import { Screen } from './screen'
import { Tabs } from './tabs'

type View = 'todas' | 'pilotos' | 'pecas' | 'sets' | 'universos'
const KIND: Partial<Readonly<Record<View, CardKind>>> = { pilotos: 'piloto', pecas: 'peca' }
const CARD_TOTAL = PILOTS.length + SET_IDS.length * SLOT_IDS.length
const PAGE = 60

/** Os quatro números da coleção. */
function Totals({ game }: { game: GameState }) {
  const { t, lang } = useLang()
  const cards = game.items.filter((item) => knownOf(item))
  const different = new Set(cards.flatMap(({ kind, ref }) => (kind === 'coringa' ? [] : [`${kind}:${ref}`]))).size
  const rare = cards.filter(({ special, edition }) => special || edition).length
  const numbers = [
    { label: FILTERS.cards, value: cards.length.toLocaleString(lang) },
    { label: FILTERS.different, value: `${different}/${CARD_TOTAL}` },
    { label: FILTERS.rare, value: rare.toLocaleString(lang) },
    { label: FILTERS.income, value: game.player.income.toLocaleString(lang) },
  ]
  return (
    <dl className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      {numbers.map(({ label, value }) => (
        <div key={label.pt} className="panel flex flex-col-reverse px-3 py-2">
          <dt className="leading-tight text-soft">{t(label)}</dt>
          <dd className="font-display text-3xl leading-none text-gold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function Collection({ game }: { game: GameState }) {
  const { t } = useLang()
  const { items, wishes } = game
  const [view, setView] = useState<View>('todas')
  const [filters, setFilters] = useState<CardFilters>(NO_FILTERS)
  const [limit, setLimit] = useState(PAGE)
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [openCard, setOpenCard] = useState<CardRef | null>(null)

  const all = useMemo(() => stacksOf(items), [items])
  const kind = KIND[view]
  const shown = useMemo(() => sortStacks(stacksOf(filterItems(items, kind ? { ...filters, kind } : filters, wishes, t)), filters, items, t), [items, wishes, filters, kind, t])
  // Pelo cartão do álbum, abre a melhor cópia; se não houver nenhuma, a ficha de quem falta.
  const open = all.find(({ key, top }) => (openCard ? top.kind === openCard.kind && top.ref === openCard.ref : key === openKey))
  const card = openCard ?? open?.top
  const close = () => {
    setOpenKey(null)
    setOpenCard(null)
  }

  return (
    <div className="flex flex-col gap-4">
      <Totals game={game} />
      <Tabs
        label={t(COLLECTION.view)}
        value={view}
        onChange={(next) => {
          setView(next)
          setLimit(PAGE)
          // Universo, set e tipo de um lado não existem no outro.
          setFilters({ ...filters, kind: 'todos', group: 'todos', type: 'todos', rarity: 'todas' })
        }}
        options={[
          { id: 'todas', label: t(COLLECTION.all) },
          { id: 'pilotos', label: t(COLLECTION.pilots) },
          { id: 'pecas', label: t(COLLECTION.parts) },
          { id: 'sets', label: t(COLLECTION.sets) },
          { id: 'universos', label: t(COLLECTION.universes) },
        ]}
      />
      {view === 'sets' ? (
        <SetList items={items} onOpen={setOpenCard} />
      ) : view === 'universos' ? (
        <UniverseList items={items} onOpen={setOpenCard} />
      ) : (
        <>
          <CardFilterBar filters={filters} onChange={setFilters} kind={kind} />
          {shown.length === 0 ? (
            <p className="py-10 text-center text-lg text-soft">{t(COLLECTION.empty)}</p>
          ) : (
            <ul className={ITEM_GRID}>
              {shown.slice(0, limit).map((stack) => (
                <li key={stack.key}>
                  <ItemCard item={stack.items.find(({ busy }) => busy === 'robo') ?? stack.top} count={stack.items.length} onClick={() => setOpenKey(stack.key)} />
                </li>
              ))}
            </ul>
          )}
          {shown.length > limit && (
            <Button tone="plain" onClick={() => setLimit(limit + PAGE)} className="self-center">
              {t(FILTERS.more, { count: shown.length - limit })}
            </Button>
          )}
        </>
      )}
      {card && <ItemDetails card={card} items={open?.items ?? []} onClose={close} />}
    </div>
  )
}

export function CollectionScreen() {
  const { t } = useLang()
  return <Screen title={t(NAV.collection)}>{({ game }) => <Collection game={game} />}</Screen>
}
