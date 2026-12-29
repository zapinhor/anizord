'use client'

import type { ReactNode } from 'react'
import { bestSlotOf } from '@/data/affinity'
import { CLASSES } from '@/data/classes'
import { MATCH_BONUS } from '@/data/levels'
import { RARITIES } from '@/data/rarities'
import { SET_IDS, SETS, STAT_IDS, STAT_LABELS } from '@/data/sets'
import { SLOT_LABELS } from '@/data/slots'
import { partStats } from '@/game/parts'
import { COLLECTION } from '@/i18n/collection'
import { NAV, UI } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { incomeOf, isFree, knownOf, nameOf, type Stack } from '@/state/items'
import { Dialog } from './bits'
import { LinkButton } from './button'
import { ItemFace } from './item-card'

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b-2 border-night py-2">
      <dt className="text-soft">{label}</dt>
      <dd className="font-bold">{children}</dd>
    </div>
  )
}

export const percentOf = (value: number) => Math.round(value * 1000) / 10

export function ItemDetails({ stack, onClose }: { stack: Stack; onClose: () => void }) {
  const { t } = useLang()
  const { top, items } = stack
  const known = knownOf(top)
  if (!known) return null
  const free = items.filter(isFree)
  const power = known.kind === 'piloto' ? SET_IDS.find((set) => SETS[set].power === known.pilot.classId) : undefined
  const stats = known.kind === 'peca' ? partStats({ set: known.set, level: top.level }) : {}
  return (
    <Dialog title={t(nameOf(top))} onClose={onClose}>
      <div className="grid gap-5 sm:grid-cols-[12rem_minmax(0,1fr)]">
        <div className="mx-auto w-44 sm:w-full">
          <ItemFace item={top} count={items.length} />
        </div>
        <div className="flex flex-col gap-4">
          <dl>
            {known.kind === 'piloto' ? (
              <>
                <Fact label={t(COLLECTION.rarity)}>{t(RARITIES[known.pilot.rarity].label)}</Fact>
                <Fact label={t(COLLECTION.universe)}>{known.pilot.animeName}</Fact>
                <Fact label={t(COLLECTION.power)}>
                  {t(CLASSES[known.pilot.classId].label)}: {t(CLASSES[known.pilot.classId].description).toLowerCase()}
                </Fact>
                <Fact label={t(COLLECTION.bestSlot)}>
                  {t(SLOT_LABELS[bestSlotOf(known.pilot.id)])} ({t(COLLECTION.bonus, { percent: percentOf(MATCH_BONUS.slot) })})
                </Fact>
                {power && (
                  <Fact label={t(COLLECTION.bestSet)}>
                    {t(SETS[power].label)} ({t(COLLECTION.bonus, { percent: percentOf(MATCH_BONUS.power) })})
                  </Fact>
                )}
                <Fact label={t(COLLECTION.energy)}>{t(COLLECTION.energyValue, { cost: known.pilot.cost })}</Fact>
              </>
            ) : (
              <>
                <Fact label={t(COLLECTION.stats)}>
                  {STAT_IDS.flatMap((id) => (stats[id] ? [`${t(STAT_LABELS[id])} ${t(COLLECTION.bonus, { percent: percentOf(stats[id]) })}`] : [])).join(', ')}
                </Fact>
                <Fact label={t(COLLECTION.setBonus)}>{t(SETS[known.set].bonusText)}</Fact>
                <Fact label={t(COLLECTION.matches)}>
                  {t(CLASSES[SETS[known.set].power].label)} ({t(COLLECTION.bonus, { percent: percentOf(MATCH_BONUS.power) })})
                </Fact>
              </>
            )}
            <Fact label={t(COLLECTION.incomeLabel)}>{t(COLLECTION.incomeValue, { count: incomeOf(top) })}</Fact>
          </dl>
          {known.kind === 'peca' && <p className="text-soft">{t(SETS[known.set].lore)}</p>}
          {known.kind === 'piloto' && (
            <p>
              <span className="text-soft">{t(UI.favourites, { count: known.pilot.favourites })}. </span>
              <a href={known.pilot.siteUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center font-bold text-gold underline underline-offset-4">
                {t(UI.profile)}
              </a>
            </p>
          )}
          {items.some(({ bound }) => bound) && <p className="text-soft">{t(COLLECTION.boundNote)}</p>}
          <div className="flex flex-wrap gap-3">
            <LinkButton href="/oficina/">{t(NAV.workshop)}</LinkButton>
            {free.length > 1 && (
              <LinkButton href="/fundir/" tone="energy">
                {t(NAV.fuse)}
              </LinkButton>
            )}
          </div>
        </div>
      </div>
    </Dialog>
  )
}
