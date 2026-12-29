'use client'

import { MOUNT_IDS, MOUNT_LABELS, WEAPONS, weaponsOf } from '@/data/weapons'
import { COLLECTION } from '@/i18n/collection'
import { UI } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { WEAPON } from '@/i18n/weapons'
import type { CardRef, Item } from '@/net/types'
import { WeaponArt } from './robot-art'

/** Todas as armas do jogo, por encaixe, com o melhor nível de cada uma que a pessoa tem. */
export function WeaponList({ items, onOpen }: { items: readonly Item[]; onOpen: (card: CardRef) => void }) {
  const { t } = useLang()
  const best = new Map<string, number>()
  for (const { kind, ref, level } of items) if (kind === 'arma') best.set(ref, Math.max(best.get(ref) ?? 0, level))
  return (
    <>
      <p className="text-soft">{t(WEAPON.arsenalNote)}</p>
      {MOUNT_IDS.map((mount) => {
        const weapons = weaponsOf(mount)
        return (
          <section key={mount} className="panel flex flex-col gap-3 p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-2xl">{t(MOUNT_LABELS[mount])}</h2>
              <span className="shrink-0 rounded-full bg-night px-3 py-0.5 font-bold tabular-nums">{t(COLLECTION.owned, { count: weapons.filter((id) => best.has(id)).length, total: weapons.length })}</span>
            </div>
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-7">
              {weapons.map((id) => {
                const level = best.get(id) ?? 0
                return (
                  <li key={id}>
                    <button type="button" onClick={() => onOpen({ kind: 'arma', ref: id })} className="flex h-full w-full cursor-pointer flex-col items-center gap-1 rounded-lg text-center">
                      <span className={`halftone flex aspect-square w-full items-center justify-center rounded-lg ${level > 0 ? '' : 'opacity-30 grayscale'}`}>
                        <WeaponArt id={id} className="w-[88%]" />
                      </span>
                      <span className="text-sm leading-tight">{t(WEAPONS[id].label)}</span>
                      <span className={`mt-auto text-sm font-bold ${level > 0 ? 'text-gold' : 'text-soft'}`}>{level > 0 ? t(UI.level, { level }) : t(COLLECTION.missing)}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </>
  )
}
