'use client'

import { Fragment } from 'react'
import { EDITIONS } from '@/data/editions'
import { ROMAN } from '@/data/levels'
import { FUSION } from '@/i18n/collection'
import { UI } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import type { Item } from '@/net/types'
import { foilChance, recipeOf, resultOf } from '@/state/fusion'
import { knownOf, nameOf } from '@/state/items'
import { Button } from './button'
import { ItemCard, ItemFace } from './item-card'

const SPOT = 'w-full max-w-28 min-w-0 flex-1 short:max-w-18'
const ODDS = 'flex flex-col gap-1 text-center text-xs leading-tight font-bold sm:text-sm'
const EMPTY = 'flex aspect-[2/3] w-full items-center justify-center rounded-xl border-3 border-dashed border-line p-1 text-center leading-tight font-semibold text-soft'

/** Coringas do mesmo tipo dividem um lugar só. */
function spotsOf(chosen: readonly Item[]): (readonly Item[])[] {
  const spots: Item[][] = []
  for (const item of chosen) {
    const same = item.kind === 'coringa' ? spots.find(([first]) => first?.kind === 'coringa' && first.ref === item.ref) : undefined
    if (same) same.push(item)
    else spots.push([item])
  }
  return spots
}

function Hint({ chosen }: { chosen: readonly Item[] }) {
  const { t } = useLang()
  const card = chosen.find(({ kind }) => kind !== 'coringa')
  const jokers = chosen.filter(({ kind }) => kind === 'coringa')
  const mold = jokers[0] && knownOf(jokers[0])
  const chance = foilChance(chosen)
  if (chance > 0 && chance < 100) return t(FUSION.foilNote, { count: chance })
  if (recipeOf(chosen)) return chosen.some(({ bound }) => bound) ? t(FUSION.boundNote) : t(FUSION.gone)
  if (!card && mold?.kind === 'coringa' && mold.edition) return t(FUSION.hintMold, { level: ROMAN[EDITIONS[mold.edition].level - 1] ?? '' })
  if (card && jokers.length > 0) return t(FUSION.hintJokers, { count: card.level, missing: card.level - jokers.length })
  return t(card ? FUSION.hintMissing : FUSION.hintPick)
}

interface FusionTableProps {
  readonly chosen: readonly Item[]
  readonly busy: boolean
  /** Fusões de pares que o botão de fundir todas faz. */
  readonly total: number
  readonly onTake: (items: readonly Item[]) => void
  readonly onClear: () => void
  readonly onFuse: () => void
  readonly onFuseAll: () => void
}

/** A mesa: o que entra, o que sai e os botões. Fica presa no alto enquanto a lista rola. */
export function FusionTable({ chosen, busy, total, onTake, onClear, onFuse, onFuseAll }: FusionTableProps) {
  const { t } = useLang()
  const recipe = recipeOf(chosen)
  const result = resultOf(chosen)
  const chance = foilChance(chosen)
  const rolls = result !== null && chance > 0 && chance < 100
  const spots = spotsOf(chosen)
  const [first, second] = chosen.filter(({ kind }) => kind !== 'coringa')
  const count = first && second && first.ref !== second.ref ? 3 : 2
  return (
    <section className="panel sticky top-1 z-10 flex flex-col items-center gap-3 p-3 pt-4 short:static sm:p-4 short:flex-row short:justify-center short:gap-6 lg:flex-row lg:justify-center lg:gap-10">
      <div className="flex w-full items-center justify-center gap-2 sm:gap-4 short:w-auto short:min-w-88 lg:w-auto lg:min-w-120">
        {Array.from({ length: count }, (_, index) => {
          const spot = spots[index]
          const top = spot?.[0]
          return (
            <Fragment key={index}>
              {index > 0 && (
                <span aria-hidden="true" className="font-display text-2xl text-gold sm:text-4xl">
                  +
                </span>
              )}
              <div className={SPOT}>
                {spot && top ? (
                  <>
                    <span className="sr-only">{t(FUSION.take, { name: t(nameOf(top)) })}</span>
                    <ItemCard item={top} count={spot.length} onClick={() => onTake(spot)} />
                  </>
                ) : (
                  <span className={EMPTY}>{t(FUSION.slot, { number: index + 1 })}</span>
                )}
              </div>
            </Fragment>
          )
        })}
        <span aria-hidden="true" className="font-display text-2xl text-gold sm:text-4xl">
          →
        </span>
        {rolls && (
          <div className={`${SPOT} ${ODDS}`}>
            <ItemFace item={{ ...result, special: true }} />
            <span className="text-gold">{t(FUSION.foilOdd, { count: chance })}</span>
          </div>
        )}
        <div className={rolls ? `${SPOT} ${ODDS}` : SPOT}>
          {rolls ? (
            <>
              <ItemFace item={{ ...result, special: false }} />
              <span className="text-soft">{t(FUSION.plainOdd, { count: 100 - chance })}</span>
            </>
          ) : result ? (
            <ItemFace item={result} />
          ) : recipe === 'mistura' && first ? (
            <span className="halftone flex aspect-[2/3] w-full flex-col items-center justify-center rounded-xl border-3 border-night p-1 text-center text-sm leading-tight font-bold text-ink">
              <span aria-hidden="true" className="font-display text-5xl leading-none">
                ?
              </span>
              {t(first.kind === 'piloto' ? FUSION.randomPilot : first.kind === 'arma' ? FUSION.randomWeapon : FUSION.randomPart)}, {t(UI.level, { level: first.level + 1 }).toLowerCase()}
            </span>
          ) : (
            <span className={EMPTY}>{t(FUSION.result)}</span>
          )}
        </div>
      </div>
      <div className="flex w-full flex-col items-center gap-3 lg:max-w-sm">
        <p role="status" className="text-center leading-tight">
          <Hint chosen={chosen} />
        </p>
        <div className="flex w-full flex-wrap justify-center gap-2 sm:gap-3">
          <Button tone="gold" disabled={busy || total === 0} onClick={onFuseAll} className="flex-1 sm:flex-none">
            {t(FUSION.all)} ({total})
          </Button>
          <Button tone="energy" disabled={busy || !recipe} onClick={onFuse} className="flex-1 sm:flex-none">
            {t(FUSION.fuse)}
          </Button>
          <Button tone="plain" disabled={busy || chosen.length === 0} onClick={onClear} aria-label={t(FUSION.clear)} title={t(FUSION.clear)}>
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </Button>
        </div>
      </div>
    </section>
  )
}
