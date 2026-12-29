'use client'

import { useState } from 'react'
import { SLOT_IDS, SLOT_LABELS, type SlotId } from '@/data/slots'
import { isWeaponSlot, MOUNT_OF } from '@/data/weapons'
import { pilotMatch } from '@/game/parts'
import { crewOf, energyUse } from '@/game/robot'
import { loadUse } from '@/game/weapons'
import { NAV } from '@/i18n/ui'
import { WORKSHOP } from '@/i18n/workshop'
import { useLang } from '@/i18n/use-lang'
import { WEAPON } from '@/i18n/weapons'
import type { GameState, Item, SlotItems } from '@/net/types'
import { setsOf } from '@/render/battle/rig'
import { draftBuild, draftOf, issuesOf, isSameDraft, NAME_RULE, placePart, placePilot, placeWeapon, suggestName, type Draft } from '@/state/draft'
import { knownOf, stacksOf } from '@/state/items'
import { saveRobot } from '@/state/session'
import { ErrorNote, Panel, Steps } from './bits'
import { Button, LinkButton } from './button'
import { ITEM_GRID, ItemCard } from './item-card'
import { RobotArt } from './robot-art'
import { Screen } from './screen'
import { Tabs } from './tabs'
import { TextField } from './text-field'
import { useAction } from './use-action'
import { WeaponNote } from './weapon-note'
import { SlotButton } from './workshop-slot'
import { WorkshopStats } from './workshop-stats'

function Workshop({ game }: { game: GameState }) {
  const { t } = useLang()
  const { run, busy, error } = useAction()
  const saved = draftOf(game)
  const [draft, setDraft] = useState<Draft>(saved)
  const [slot, setSlot] = useState<SlotId>('cabeca')
  const [picked, setPicked] = useState<Exclude<Item['kind'], 'coringa'>>('arma')
  const [done, setDone] = useState(false)

  const armSlot = isWeaponSlot(slot) ? slot : null
  // O tronco não leva arma.
  const kind = picked === 'arma' && !armSlot ? 'peca' : picked
  const usable = game.items.filter(({ busy: use }) => use !== 'leilao')
  const build = draftBuild(draft, usable, game.prestige.perks)
  const crew = build && crewOf(build)
  const issues = issuesOf(build)
  const energy = crew && energyUse(crew)
  const load = build && loadUse(build.weapons, build.parts)
  const changed = !isSameDraft(draft, saved)
  const change = (next: Draft) => {
    setDraft(next)
    setDone(false)
  }

  const options = stacksOf(usable, kind).filter(({ top }) => {
    const known = knownOf(top)
    return known?.kind === 'piloto' || (known?.kind === 'peca' && known.slot === slot) || (known?.kind === 'arma' && armSlot !== null && known.info.mount === MOUNT_OF[armSlot])
  })
  const chosen = draft.slots[slot]?.[kind === 'piloto' ? 'pilot' : kind === 'arma' ? 'weapon' : 'part']
  const place = (id: string) => (kind === 'piloto' ? placePilot(draft, usable, slot, id) : kind === 'peca' ? placePart(draft, slot, id) : armSlot ? placeWeapon(draft, armSlot, id) : draft)
  const worn = (id: string) => SLOT_IDS.some((other) => draft.slots[other]?.weapon === id)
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
          <div className="halftone sticky top-2 z-10 flex justify-center rounded-2xl border-3 border-night lg:static">{build && <RobotArt sets={setsOf(build.parts)} weapons={build.weapons} label={draft.name} className="w-44 sm:w-64 lg:w-96" />}</div>
          <Panel className="order-1 flex flex-col gap-3 lg:order-none">
            <TextField label={t(WORKSHOP.name)} value={draft.name} onChange={(name) => change({ ...draft, name })} maxLength={24} pattern={NAME_RULE} autoComplete="off" />
            {energy && (
              <div className="flex flex-col gap-1.5">
                <p className="font-bold">{t(WORKSHOP.energy, { cost: energy.cost, limit: energy.limit })}</p>
                <Steps done={Math.min(energy.cost, energy.limit)} total={energy.limit} className={energy.fits ? 'bg-energy' : 'bg-alert'} />
                <p className="text-soft">{t(energy.fits ? WORKSHOP.energyNote : WORKSHOP.tooMuch)}</p>
              </div>
            )}
            {load && (
              <div className="flex flex-col gap-1.5">
                <p className="font-bold">{t(WORKSHOP.load, { weight: load.weight, limit: load.limit })}</p>
                <Steps done={Math.min(load.weight, load.limit)} total={load.limit} className={load.fits ? 'bg-gold' : 'bg-alert'} />
                <p className="text-soft">{t(load.fits ? WORKSHOP.loadNote : WORKSHOP.tooHeavy)}</p>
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
            onChange={setPicked}
            options={[
              ...(armSlot ? [{ id: 'arma' as const, label: t(WORKSHOP.weapon) }] : []),
              { id: 'peca', label: `${t(WORKSHOP.part)}: ${t(SLOT_LABELS[slot])}` },
              { id: 'piloto', label: t(WORKSHOP.pilot) },
            ]}
          />
          {kind === 'arma' && armSlot && build && <WeaponNote slot={armSlot} build={build} onRemove={() => change(placeWeapon(draft, armSlot, null))} />}
          <ul className={`${ITEM_GRID} lg:px-4 lg:max-h-[36rem] lg:overflow-y-auto`}>
            {options.map(({ key, items }) => {
              const current = items.find(({ id }) => id === chosen)
              const item = current ?? items.find(({ id }) => !worn(id)) ?? items[0]
              if (!item) return null
              const known = knownOf(item)
              const elsewhere = kind === 'piloto' && !current ? SLOT_IDS.find((id) => items.some((same) => same.id === draft.slots[id]?.pilot)) : undefined
              const best = known?.kind === 'piloto' && build && pilotMatch(known.pilot, slot, build.parts[slot])
              const note = known?.kind === 'arma' ? t(WEAPON.weighs, { count: known.info.weight }) : elsewhere ? t(SLOT_LABELS[elsewhere]) : best && (best.power || best.slot) ? `+${(best.power ? 5 : 0) + (best.slot ? 5 : 0)}%` : undefined
              return (
                <li key={key}>
                  <ItemCard
                    item={{ ...item, busy: null }}
                    count={items.length}
                    note={note}
                    selected={current !== undefined}
                    onClick={() => change(place(item.id))}
                  />
                </li>
              )
            })}
          </ul>
        </div>
      </div>
      {build && crew && <WorkshopStats build={build} saved={draftBuild(saved, usable, game.prestige.perks)} />}
    </div>
  )
}

export function WorkshopScreen() {
  const { t } = useLang()
  return <Screen title={t(NAV.workshop)}>{({ game }) => <Workshop game={game} />}</Screen>
}
