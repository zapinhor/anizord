'use client'

import { useId, useState, type ReactNode } from 'react'
import { ANIMES } from '@/data/animes'
import { CLASS_IDS, CLASSES } from '@/data/classes'
import { EDITION_IDS, EDITIONS } from '@/data/editions'
import { ROMAN } from '@/data/levels'
import { RARITIES, RARITY_IDS } from '@/data/rarities'
import { SET_IDS, SETS } from '@/data/sets'
import { SLOT_IDS, SLOT_LABELS } from '@/data/slots'
import { MOUNT_IDS, MOUNT_LABELS } from '@/data/weapons'
import { COLLECTION } from '@/i18n/collection'
import { EDITION } from '@/i18n/editions'
import { FILTERS } from '@/i18n/filters'
import { PACKS } from '@/i18n/packs'
import { useLang } from '@/i18n/use-lang'
import { WEAPON } from '@/i18n/weapons'
import type { CardKind } from '@/net/types'
import { activeFilters, groupOfAnime, groupOfSet, NO_FILTERS, SORT_IDS, typeOfMount, typeOfPower, typeOfSlot, type Answer, type CardFilters, type LevelFilter } from '@/state/filters'
import { Button } from './button'
import { Select, Tabs, type Choice } from './tabs'

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span aria-hidden="true" className="font-semibold text-soft">
        {label}
      </span>
      {children}
    </div>
  )
}

interface CardFilterBarProps {
  readonly filters: CardFilters
  readonly onChange: (filters: CardFilters) => void
  /** Tipo de carta já escolhido pela tela. Sem ele, o painel deixa escolher. */
  readonly kind?: CardKind
  /** Perguntas que não fazem sentido nesta lista. */
  readonly without?: readonly ('wished' | 'locked' | 'used' | 'repeated')[]
}

const QUESTIONS = ['wished', 'locked', 'used', 'repeated'] as const
const LEVELS: readonly LevelFilter[] = ['todos', '1', '2', '3', '4', '5', 'S']

/** Busca, ordem e um painel com os filtros. A lista é de quem usa. */
export function CardFilterBar({ filters, onChange, kind, without = [] }: CardFilterBarProps) {
  const { t } = useLang()
  const [open, setOpen] = useState(false)
  const panel = useId()
  const active = activeFilters(filters)
  const set = (change: Partial<CardFilters>) => onChange({ ...filters, ...change })
  const shown = kind ?? filters.kind
  const [pilots, parts, weapons] = [shown !== 'peca' && shown !== 'arma', shown !== 'piloto' && shown !== 'arma', shown !== 'piloto' && shown !== 'peca']
  const any: Choice<string> = { id: 'todos', label: t(FILTERS.any) }
  const answers = (['tanto', 'sim', 'nao'] as const satisfies readonly Answer[]).map((id) => ({ id, label: t(FILTERS[id]) }))

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <input
          type="search"
          value={filters.text}
          onChange={(event) => set({ text: event.target.value })}
          aria-label={t(FILTERS.search)}
          placeholder={t(FILTERS.search)}
          className="min-h-11 min-w-0 flex-[1_1_100%] rounded-xl border-3 border-night bg-panel px-3 font-semibold text-white placeholder:text-soft sm:flex-[1_1_14rem]"
        />
        <Select label={t(FILTERS.sort)} value={filters.sort} onChange={(sort) => set({ sort })} options={SORT_IDS.map((id) => ({ id, label: t(FILTERS[id]) }))} />
        <button
          type="button"
          aria-label={t(filters.down ? FILTERS.down : FILTERS.up)}
          title={t(filters.down ? FILTERS.down : FILTERS.up)}
          onClick={() => set({ down: !filters.down })}
          className="flex min-h-11 w-11 cursor-pointer items-center justify-center rounded-xl border-3 border-night bg-panel"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className={`size-6 transition-transform ${filters.down ? '' : 'rotate-180'}`} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 4v16M6 14l6 6 6-6" />
          </svg>
        </button>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panel}
          onClick={() => setOpen(!open)}
          className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-3 border-night px-3 font-bold ${open ? 'bg-flame text-ink' : 'bg-panel'}`}
        >
          {t(FILTERS.open)}
          {active > 0 && <span className="min-w-6 rounded-full bg-gold px-1.5 text-center text-ink tabular-nums">{active}</span>}
        </button>
      </div>
      <div id={panel} hidden={!open} className="panel p-4">
        <div className="grid grid-cols-2 gap-x-3 gap-y-4 lg:grid-cols-4">
          {!kind && (
            <Field label={t(FILTERS.kind)}>
              <Select
                label={t(FILTERS.kind)}
                value={filters.kind}
                onChange={(next) => set({ kind: next, group: 'todos', type: 'todos' })}
                options={[{ id: 'todos', label: t(FILTERS.any) }, { id: 'piloto', label: t(COLLECTION.pilots) }, { id: 'peca', label: t(COLLECTION.parts) }, { id: 'arma', label: t(WEAPON.title) }]}
              />
            </Field>
          )}
          <Field label={t(kind === 'piloto' ? COLLECTION.anime : kind ? COLLECTION.setName : FILTERS.group)}>
            <Select
              label={t(FILTERS.group)}
              value={filters.group}
              onChange={(group) => set({ group })}
              options={[any, ...(pilots ? ANIMES.map(({ id, label }) => ({ id: groupOfAnime(id), label })) : []), ...(parts || weapons ? SET_IDS.map((id) => ({ id: groupOfSet(id), label: t(SETS[id].label) })) : [])]}
            />
          </Field>
          <Field label={t(FILTERS.type)}>
            <Select
              label={t(FILTERS.type)}
              value={filters.type}
              onChange={(type) => set({ type })}
              options={[any, ...(pilots ? CLASS_IDS.map((id) => ({ id: typeOfPower(id), label: t(CLASSES[id].label) })) : []), ...(parts ? SLOT_IDS.map((id) => ({ id: typeOfSlot(id), label: t(SLOT_LABELS[id]) })) : []), ...(weapons ? MOUNT_IDS.map((id) => ({ id: typeOfMount(id), label: t(MOUNT_LABELS[id]) })) : [])]}
            />
          </Field>
          {(pilots || weapons) && (
            <Field label={t(FILTERS.rarity)}>
              <Select
                label={t(FILTERS.rarity)}
                value={filters.rarity}
                onChange={(rarity) => set({ rarity })}
                options={[{ id: 'todas', label: t(FILTERS.any) }, ...RARITY_IDS.map((id) => ({ id, label: t(RARITIES[id].label) }))]}
              />
            </Field>
          )}
          <Field label={t(FILTERS.finish)}>
            <Select
              label={t(FILTERS.finish)}
              value={filters.finish}
              onChange={(finish) => set({ finish })}
              options={[
                { id: 'todos', label: t(FILTERS.any) },
                { id: 'comum', label: t(EDITION.regular) },
                { id: 'brilhante', label: t(PACKS.special) },
                ...EDITION_IDS.map((id) => ({ id, label: t(EDITIONS[id].label) })),
              ]}
            />
          </Field>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label={t(FILTERS.level)}>
            <Tabs label={t(FILTERS.level)} value={filters.level} onChange={(level) => set({ level })} options={LEVELS.map((id) => ({ id, label: id === 'todos' ? t(FILTERS.any) : (ROMAN[Number(id) - 1] ?? id) }))} />
          </Field>
          {QUESTIONS.filter((id) => !without.includes(id)).map((id) => (
            <Field key={id} label={t(FILTERS[id])}>
              <Tabs label={t(FILTERS[id])} value={filters[id]} onChange={(answer) => set({ [id]: answer })} options={answers} />
            </Field>
          ))}
        </div>
        <Button tone="plain" disabled={active === 0} onClick={() => onChange({ ...NO_FILTERS, text: filters.text, sort: filters.sort, down: filters.down, kind: filters.kind })} className="mt-4">
          {t(FILTERS.clear)}
        </Button>
      </div>
    </div>
  )
}
