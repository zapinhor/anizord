'use client'

import { useState } from 'react'
import { ANIMES } from '@/data/animes'
import { RARITIES, RARITY_IDS, type RarityId } from '@/data/rarities'
import { SET_IDS, SETS, type SetId } from '@/data/sets'
import { SLOT_IDS, SLOT_LABELS, type SlotId } from '@/data/slots'
import { COLLECTION } from '@/i18n/collection'
import { NAV } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import type { CardRef, Item } from '@/net/types'
import { knownOf, stacksOf, type Stack } from '@/state/items'
import { SetList, UniverseList } from './albums'
import { ITEM_GRID, ItemCard } from './item-card'
import { ItemDetails } from './item-details'
import { Screen } from './screen'
import { Select, Tabs } from './tabs'

type View = 'pilotos' | 'pecas' | 'sets' | 'universos'

/** Um cartão por grupo de iguais. Se um deles está no robô, o cartão avisa. */
function Stacks({ stacks, onOpen }: { stacks: readonly Stack[]; onOpen: (stack: Stack) => void }) {
  const { t } = useLang()
  if (stacks.length === 0) return <p className="py-10 text-center text-lg text-soft">{t(COLLECTION.empty)}</p>
  return (
    <ul className={ITEM_GRID}>
      {stacks.map((stack) => (
        <li key={stack.key}>
          <ItemCard item={stack.items.find(({ busy }) => busy === 'robo') ?? stack.top} count={stack.items.length} onClick={() => onOpen(stack)} />
        </li>
      ))}
    </ul>
  )
}

function Collection({ items }: { items: readonly Item[] }) {
  const { t } = useLang()
  const [view, setView] = useState<View>('pilotos')
  const [rarity, setRarity] = useState<RarityId | 'todas'>('todas')
  const [anime, setAnime] = useState('todos')
  const [set, setSet] = useState<SetId | 'todos'>('todos')
  const [slot, setSlot] = useState<SlotId | 'todas'>('todas')
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [openCard, setOpenCard] = useState<CardRef | null>(null)

  const stacks = stacksOf(items)
  // Pelo cartão do álbum, abre a melhor cópia; se não houver nenhuma, a ficha de quem falta.
  const open = stacks.find(({ key, top }) => (openCard ? top.kind === openCard.kind && top.ref === openCard.ref : key === openKey))
  const card = openCard ?? open?.top
  const close = () => {
    setOpenKey(null)
    setOpenCard(null)
  }
  const shown = stacks.filter(({ top }) => {
    const known = knownOf(top)
    if (known?.kind === 'piloto') return view === 'pilotos' && (rarity === 'todas' || known.pilot.rarity === rarity) && (anime === 'todos' || String(known.pilot.animeId) === anime)
    if (known?.kind === 'peca') return view === 'pecas' && (set === 'todos' || known.set === set) && (slot === 'todas' || known.slot === slot)
    // Coringa serve para os dois lados, então aparece nos dois.
    return known?.kind === 'coringa' && (view === 'pilotos' || view === 'pecas')
  })

  return (
    <div className="flex flex-col gap-4">
      <Tabs
        label={t(COLLECTION.view)}
        value={view}
        onChange={setView}
        options={[
          { id: 'pilotos', label: t(COLLECTION.pilots) },
          { id: 'pecas', label: t(COLLECTION.parts) },
          { id: 'sets', label: t(COLLECTION.sets) },
          { id: 'universos', label: t(COLLECTION.universes) },
        ]}
      />
      {view === 'pilotos' && (
        <div className="flex gap-2">
          <Select
            label={t(COLLECTION.allRarities)}
            value={rarity}
            onChange={setRarity}
            options={[{ id: 'todas', label: t(COLLECTION.allRarities) }, ...RARITY_IDS.map((id) => ({ id, label: t(RARITIES[id].label) }))]}
          />
          <Select
            label={t(COLLECTION.allUniverses)}
            value={anime}
            onChange={setAnime}
            options={[{ id: 'todos', label: t(COLLECTION.allUniverses) }, ...ANIMES.map(({ id, label }) => ({ id: String(id), label }))]}
          />
        </div>
      )}
      {view === 'pecas' && (
        <div className="flex gap-2">
          <Select label={t(COLLECTION.allSets)} value={set} onChange={setSet} options={[{ id: 'todos', label: t(COLLECTION.allSets) }, ...SET_IDS.map((id) => ({ id, label: t(SETS[id].label) }))]} />
          <Select label={t(COLLECTION.allSlots)} value={slot} onChange={setSlot} options={[{ id: 'todas', label: t(COLLECTION.allSlots) }, ...SLOT_IDS.map((id) => ({ id, label: t(SLOT_LABELS[id]) }))]} />
        </div>
      )}
      {view === 'sets' ? <SetList items={items} onOpen={setOpenCard} /> : view === 'universos' ? <UniverseList items={items} onOpen={setOpenCard} /> : <Stacks stacks={shown} onOpen={({ key }) => setOpenKey(key)} />}
      {card && <ItemDetails card={card} items={open?.items ?? []} onClose={close} />}
    </div>
  )
}

export function CollectionScreen() {
  const { t } = useLang()
  return <Screen title={t(NAV.collection)}>{({ game }) => <Collection items={game.items} />}</Screen>
}
