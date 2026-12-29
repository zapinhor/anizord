'use client'

import { useState } from 'react'
import { SETS } from '@/data/sets'
import { SLOT_IDS, SLOT_LABELS, type SlotId } from '@/data/slots'
import { pilotMatch } from '@/game/parts'
import { crewOf, energyUse } from '@/game/robot'
import { NAV } from '@/i18n/ui'
import { WORKSHOP } from '@/i18n/workshop'
import { useLang } from '@/i18n/use-lang'
import type { GameState, Item, SlotItems } from '@/net/types'
import type { SetBySlot } from '@/render/svg'
import { draftBuild, draftOf, issuesOf, isSameDraft, NAME_RULE, placePart, placePilot, suggestName, type Draft } from '@/state/draft'
import { knownOf, stacksOf } from '@/state/items'
import { saveRobot } from '@/state/session'
import { ErrorNote, Panel, Steps } from './bits'
import { Button, LinkButton } from './button'
import { ITEM_GRID, ItemCard } from './item-card'
import { PilotPhoto } from './pilot-photo'
import { RobotArt } from './robot-art'
import { Screen } from './screen'
import { Tabs } from './tabs'
import { TextField } from './text-field'
import { useAction } from './use-action'
import { WorkshopStats } from './workshop-stats'

function SlotButton({ slot, draft, items, active, onClick }: { slot: SlotId; draft: Draft; items: readonly Item[]; active: boolean; onClick: () => void }) {
  const { t } = useLang()
  const find = (id: string | undefined) => items.find((item) => item.id === id)
  const [pilotItem, partItem] = [find(draft.slots[slot]?.pilot), find(draft.slots[slot]?.part)]
  const [pilot, part] = [pilotItem && knownOf(pilotItem), partItem && knownOf(partItem)]
  const match = pilot?.kind === 'piloto' && part?.kind === 'peca' && partItem ? pilotMatch(pilot.pilot, slot, { set: part.set, level: partItem.level }) : null
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`flex min-h-16 cursor-pointer items-center gap-2 rounded-xl border-3 px-2 py-2 sm:gap-3 sm:px-3 text-left ${active ? 'border-energy bg-panel' : 'border-night bg-panel hover:border-line'}`}
    >
      <span className="relative shrink-0">
        {pilot?.kind === 'piloto' && <PilotPhoto pilot={pilot.pilot} className="block h-20 w-15 rounded-lg" />}
        {match && (match.power || match.slot) && (
          <span className="absolute inset-x-0 bottom-0 rounded-b-lg bg-energy text-center text-sm leading-tight font-bold text-ink">+{(match.power ? 5 : 0) + (match.slot ? 5 : 0)}%</span>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-soft">{t(SLOT_LABELS[slot])}</span>
        <span className="line-clamp-2 leading-tight font-bold break-words">{pilot?.kind === 'piloto' && pilot.pilot.name}</span>
        <span className="block truncate text-sm leading-tight">{part?.kind === 'peca' && t(SETS[part.set].label)}</span>
      </span>
    </button>
  )
}

function Workshop({ game }: { game: GameState }) {
  const { t } = useLang()
  const { run, busy, error } = useAction()
  const saved = draftOf(game)
  const [draft, setDraft] = useState<Draft>(saved)
  const [slot, setSlot] = useState<SlotId>('cabeca')
  const [kind, setKind] = useState<Item['kind']>('peca')
  const [done, setDone] = useState(false)

  const usable = game.items.filter(({ busy: use }) => use !== 'leilao')
  const build = draftBuild(draft, usable)
  const crew = build && crewOf(build)
  const issues = issuesOf(build)
  const energy = crew && energyUse(crew)
  const changed = !isSameDraft(draft, saved)
  const sets = build && (Object.fromEntries(SLOT_IDS.map((id) => [id, build.parts[id].set])) as SetBySlot)
  const change = (next: Draft) => {
    setDraft(next)
    setDone(false)
  }

  const options = stacksOf(usable, kind).filter(({ top }) => {
    const known = knownOf(top)
    return known?.kind === 'piloto' || (known?.kind === 'peca' && known.slot === slot)
  })
  const chosen = draft.slots[slot]?.[kind === 'piloto' ? 'pilot' : 'part']
  const save = () =>
    void run(async () => {
      await saveRobot(draft.name.trim(), draft.slots as SlotItems)
      setDone(true)
    })

  return (
    <div className="flex flex-col gap-4">
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        {/* No celular o robô fica preso no topo enquanto se escolhe a peça. */}
        <div className="contents lg:sticky lg:top-6 lg:flex lg:flex-col lg:gap-4">
          <div className="halftone sticky top-2 z-10 flex justify-center rounded-2xl border-3 border-night lg:static">{sets && <RobotArt sets={sets} label={draft.name} className="w-44 sm:w-64 lg:w-96" />}</div>
          <Panel className="order-1 flex flex-col gap-3 lg:order-none">
            <TextField label={t(WORKSHOP.name)} value={draft.name} onChange={(name) => change({ ...draft, name })} maxLength={24} pattern={NAME_RULE} autoComplete="off" />
            {energy && (
              <div className="flex flex-col gap-1.5">
                <p className="font-bold">{t(WORKSHOP.energy, { cost: energy.cost, limit: energy.limit })}</p>
                <Steps done={Math.min(energy.cost, energy.limit)} total={energy.limit} className={energy.fits ? 'bg-energy' : 'bg-alert'} />
                <p className="text-soft">{t(energy.fits ? WORKSHOP.energyNote : WORKSHOP.tooMuch)}</p>
              </div>
            )}
            <ErrorNote error={error} />
            {done && (
              <p role="status" className="font-bold text-energy">
                {t(WORKSHOP.saved)}
              </p>
            )}
            <div className="flex flex-wrap gap-3">
              {changed ? (
                <>
                  <Button tone="gold" disabled={busy || !build || issues.length > 0 || !new RegExp(`^${NAME_RULE}$`).test(draft.name.trim())} onClick={save}>
                    {t(WORKSHOP.save)}
                  </Button>
                  <Button tone="plain" disabled={busy} onClick={() => change(saved)}>
                    {t(WORKSHOP.undo)}
                  </Button>
                </>
              ) : (
                <LinkButton href="/lutar/" tone="gold">
                  {t(WORKSHOP.fight)}
                </LinkButton>
              )}
              {build && (
                <Button tone="plain" onClick={() => change({ ...draft, name: suggestName(build) })}>
                  {t(WORKSHOP.suggest)}
                </Button>
              )}
            </div>
          </Panel>
        </div>
        <div className="flex flex-col gap-4">
          <div role="group" aria-label={t(WORKSHOP.slots)} className="grid grid-cols-2 gap-2">
            {SLOT_IDS.map((id) => (
              <SlotButton key={id} slot={id} draft={draft} items={usable} active={id === slot} onClick={() => setSlot(id)} />
            ))}
          </div>
          <Tabs
            label={t(WORKSHOP.change)}
            value={kind}
            onChange={setKind}
            options={[
              { id: 'peca', label: `${t(WORKSHOP.part)}: ${t(SLOT_LABELS[slot])}` },
              { id: 'piloto', label: t(WORKSHOP.pilot) },
            ]}
          />
          <ul className={`${ITEM_GRID} p-1 lg:max-h-[36rem] lg:overflow-y-auto`}>
            {options.map(({ key, items }) => {
              const current = items.find(({ id }) => id === chosen)
              const item = current ?? items[0]
              if (!item) return null
              const known = knownOf(item)
              const elsewhere = kind === 'piloto' && !current ? SLOT_IDS.find((id) => items.some((same) => same.id === draft.slots[id]?.pilot)) : undefined
              const best = known?.kind === 'piloto' && build && pilotMatch(known.pilot, slot, build.parts[slot])
              const note = elsewhere ? t(SLOT_LABELS[elsewhere]) : best && (best.power || best.slot) ? `+${(best.power ? 5 : 0) + (best.slot ? 5 : 0)}%` : undefined
              return (
                <li key={key}>
                  <ItemCard
                    item={{ ...item, busy: null }}
                    count={items.length}
                    note={note}
                    selected={current !== undefined}
                    onClick={() => change(kind === 'piloto' ? placePilot(draft, usable, slot, item.id) : placePart(draft, slot, item.id))}
                  />
                </li>
              )
            })}
          </ul>
        </div>
      </div>
      {build && crew && <WorkshopStats build={build} saved={draftBuild(saved, usable)} />}
    </div>
  )
}

export function WorkshopScreen() {
  const { t } = useLang()
  return <Screen title={t(NAV.workshop)}>{({ game }) => <Workshop game={game} />}</Screen>
}
