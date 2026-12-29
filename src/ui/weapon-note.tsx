'use client'

import type { ClassId } from '@/data/classes'
import type { SetId } from '@/data/sets'
import { FISTS, MOUNT_OF, WEAPON_AFFINITY, WEAPON_MATCH, WEAPON_SLOT_LABELS, type WeaponSlot } from '@/data/weapons'
import { buildProfile } from '@/game/profile'
import { crewOf, type RobotBuild } from '@/game/robot'
import { damagePerSecond, type ArmedWeapon } from '@/game/weapons'
import { useLang } from '@/i18n/use-lang'
import { WEAPON } from '@/i18n/weapons'
import { WORKSHOP } from '@/i18n/workshop'
import { Button } from './button'
import { percentOf } from './fact'

interface WeaponLineProps {
  readonly weapon: ArmedWeapon
  readonly pilot: ClassId
  readonly torso: SetId
}

/** Quanto a arma rende neste robô e de onde vêm os bônus dela. */
export function WeaponLine({ weapon, pilot, torso }: WeaponLineProps) {
  const { t } = useLang()
  const { info, slot } = weapon
  const damage = Math.round(damagePerSecond(weapon))
  const armed = info !== FISTS
  return (
    <span className="flex flex-wrap items-baseline gap-x-2">
      <span className="text-soft">{t(WEAPON_SLOT_LABELS[slot])}:</span>
      <strong>{t(info.label)}</strong>
      <span className="tabular-nums">{damage > 0 ? t(WORKSHOP.perSecond, { count: damage }) : t(WEAPON.none)}</span>
      {armed && info.power === pilot && <span className="font-bold text-energy">{t(WORKSHOP.matchPilot, { percent: percentOf(WEAPON_MATCH) })}</span>}
      {armed && info.paint === torso && <span className="font-bold text-gold">{t(WORKSHOP.matchTorso, { percent: percentOf(WEAPON_AFFINITY) })}</span>}
    </span>
  )
}

/** Resumo da arma do encaixe escolhido, por cima da lista de armas. */
export function WeaponNote({ slot, build, onRemove }: { slot: WeaponSlot; build: RobotBuild; onRemove: () => void }) {
  const { t } = useLang()
  const crew = crewOf(build)
  if (!crew) return null
  const weapon = buildProfile(build).weapons.find((option) => option.slot === slot)
  if (!build.weapons[slot] || !weapon) return <p className="text-soft">{t(MOUNT_OF[slot] === 'mao' ? WORKSHOP.bareHand : WORKSHOP.bareSlot)}</p>
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 flex-1 basis-64">
        <WeaponLine weapon={weapon} pilot={crew[slot].classId} torso={build.parts.tronco.set} />
        <p>{t(weapon.info.text)}</p>
      </div>
      <Button tone="plain" onClick={onRemove}>
        {t(WORKSHOP.removeWeapon)}
      </Button>
    </div>
  )
}
