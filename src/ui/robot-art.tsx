'use client'

import { skinOf, type EditionId } from '@/data/editions'
import type { SetId } from '@/data/sets'
import type { SlotId } from '@/data/slots'
import { SLOT_IDS } from '@/data/slots'
import { WEAPON_SLOTS, type WeaponId } from '@/data/weapons'
import type { RobotWeapons } from '@/game/weapons'
import { partSvg, robotSvg, weaponSvg, type SetBySlot } from '@/render/svg'
import { svgSrc } from './svg-url'

export function RobotArt({ sets, weapons = {}, label, className = '' }: { sets: SetBySlot; weapons?: RobotWeapons; label: string; className?: string }) {
  const arms = WEAPON_SLOTS.map((slot) => (weapons[slot] ? `${weapons[slot].id}.${weapons[slot].level}.${weapons[slot].edition ?? ''}` : ''))
  const src = svgSrc([...SLOT_IDS.map((slot) => sets[slot]), ...arms].join('-'), () => robotSvg(sets, 'width="640" height="640"', weapons))
  // eslint-disable-next-line @next/next/no-img-element -- desenho feito pelo próprio jogo, sem arquivo para otimizar
  return <img src={src} alt={label} width={640} height={640} className={`h-auto max-w-full ${className}`} />
}

export function PartArt({ set, slot, edition, className = '' }: { set: SetId; slot: SlotId; edition?: EditionId | null; className?: string }) {
  const skin = skinOf(set, edition)
  const src = svgSrc(`${skin}:${slot}`, () => partSvg(skin, slot, 'width="200" height="200"'))
  // eslint-disable-next-line @next/next/no-img-element -- idem
  return <img src={src} alt="" width={200} height={200} className={`h-auto max-w-full ${className}`} />
}

export function WeaponArt({ id, edition, className = '' }: { id: WeaponId; edition?: EditionId | null; className?: string }) {
  const src = svgSrc(`arma:${id}:${edition ?? ''}`, () => weaponSvg(id, edition ?? null, 'width="200" height="200"'))
  // eslint-disable-next-line @next/next/no-img-element -- idem
  return <img src={src} alt="" width={200} height={200} className={`h-auto max-w-full ${className}`} />
}
