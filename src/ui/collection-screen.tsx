'use client'

import { useState } from 'react'
import { ANIMES } from '@/data/animes'
import { PILOTS } from '@/data/pilots'
import { RARITIES, RARITY_IDS, type RarityId } from '@/data/rarities'
import { SET_IDS, SETS, type SetId } from '@/data/sets'
import { SLOT_IDS, SLOT_LABELS, type SlotId } from '@/data/slots'
import { COLLECTION } from '@/i18n/collection'
import { NAV, UI } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import type { Item } from '@/net/types'
import { knownOf, stacksOf, type Stack } from '@/state/items'
import { ClassIcon } from './class-icon'
import { ITEM_GRID, ItemCard, LevelPips } from './item-card'
import { ItemDetails } from './item-details'
import { PartArt } from './robot-art'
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

function Progress({ count, total }: { count: number; total: number }) {
  const { t } = useLang()
  return (
    <span className={`rounded-full px-3 py-0.5 font-bold tabular-nums ${count === total ? 'bg-energy text-ink' : 'bg-night text-cream'}`}>
      {count === total ? t(COLLECTION.complete) : t(COLLECTION.owned, { count, total })}
    </span>
  )
}

const bestLevel = (items: readonly Item[], ref: string) => items.reduce((best, item) => (item.ref === ref ? Math.max(best, item.level) : best), 0)

function SetList({ items }: { items: readonly Item[] }) {
  const { t } = useLang()
  return (
    <ul className="grid gap-4 lg:grid-cols-2">
      {SET_IDS.map((set) => {
        const levels = SLOT_IDS.map((slot) => ({ slot, level: bestLevel(items, `${set}:${slot}`) }))
        return (
          <li key={set} className="panel flex flex-col gap-3 p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-display text-2xl">
                <ClassIcon id={SETS[set].power} />
                {t(SETS[set].label)}
              </h2>
              <Progress count={levels.filter(({ level }) => level > 0).length} total={SLOT_IDS.length} />
            </div>
            <ul className="grid grid-cols-5 gap-2">
              {levels.map(({ slot, level }) => (
                <li key={slot} className="flex flex-col items-center gap-1 text-center">
                  <span className={`halftone flex aspect-square w-full items-center justify-center rounded-lg ${level > 0 ? '' : 'opacity-30 grayscale'}`}>
                    <PartArt set={set} slot={slot} className="max-h-full w-auto p-1" />
                  </span>
                  <span className="text-sm leading-tight">{t(SLOT_LABELS[slot])}</span>
                  <span className={`mt-auto text-sm font-bold ${level > 0 ? 'text-gold' : 'text-soft'}`}>{level > 0 ? t(UI.level, { level }) : t(COLLECTION.missing)}</span>
                </li>
              ))}
            </ul>
            <p className="text-soft">{t(COLLECTION.halfBonus, { bonus: t(SETS[set].bonusText) })}</p>
          </li>
        )
      })}
    </ul>
  )
}

function UniverseList({ items }: { items: readonly Item[] }) {
  const { t } = useLang()
  return (
    <ul className="grid gap-4 lg:grid-cols-2">
      {ANIMES.map(({ id, label }) => {
        const pilots = PILOTS.filter(({ animeId }) => animeId === id).map((pilot) => ({ pilot, level: bestLevel(items, String(pilot.id)) }))
        return (
          <li key={id} className="panel flex flex-col gap-3 p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-2xl">{label}</h2>
              <Progress count={pilots.filter(({ level }) => level > 0).length} total={pilots.length} />
            </div>
            <ul>
              {pilots.map(({ pilot, level }) => (
                <li key={pilot.id} className="flex min-h-11 items-center gap-3 border-t-2 border-night py-1">
                  <ClassIcon id={pilot.classId} className={`size-6 ${level > 0 ? 'text-cream' : 'text-line'}`} />
                  <span className={`flex-1 leading-tight font-bold ${level > 0 ? '' : 'text-soft'}`}>
                    {pilot.name} <span className="font-medium text-soft">{t(RARITIES[pilot.rarity].label)}</span>
                  </span>
                  {level > 0 ? <LevelPips level={level} /> : <span className="text-soft">{t(COLLECTION.missing)}</span>}
                </li>
              ))}
            </ul>
          </li>
        )
      })}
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

  const stacks = stacksOf(items)
  const open = stacks.find(({ key }) => key === openKey)
  const shown = stacks.filter(({ top }) => {
    const known = knownOf(top)
    if (known?.kind === 'piloto') return view === 'pilotos' && (rarity === 'todas' || known.pilot.rarity === rarity) && (anime === 'todos' || String(known.pilot.animeId) === anime)
    if (known?.kind === 'peca') return view === 'pecas' && (set === 'todos' || known.set === set) && (slot === 'todas' || known.slot === slot)
    return false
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
      {view === 'sets' ? <SetList items={items} /> : view === 'universos' ? <UniverseList items={items} /> : <Stacks stacks={shown} onOpen={({ key }) => setOpenKey(key)} />}
      {open && <ItemDetails stack={open} onClose={() => setOpenKey(null)} />}
    </div>
  )
}

export function CollectionScreen() {
  const { t } = useLang()
  return <Screen title={t(NAV.collection)}>{({ game }) => <Collection items={game.items} />}</Screen>
}
