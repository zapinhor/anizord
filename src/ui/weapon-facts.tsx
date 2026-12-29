'use client'

import { CLASSES } from '@/data/classes'
import { RARITIES } from '@/data/rarities'
import { SETS } from '@/data/sets'
import { MOUNT_LABELS, WEAPON_AFFINITY, WEAPON_LEVEL, WEAPON_MATCH, type WeaponInfo } from '@/data/weapons'
import { GUESS_TEXT } from '@/i18n/arena'
import { COLLECTION } from '@/i18n/collection'
import { useLang } from '@/i18n/use-lang'
import { MOTION_LABELS, WEAPON } from '@/i18n/weapons'
import { Fact, percentOf } from './fact'

/** O que a arma faz, com os números do nível dela. */
export function WeaponFacts({ info, level, tune = 0 }: { info: WeaponInfo; level: number; tune?: number }) {
  const { t, lang } = useLang()
  const format = (value: number) => value.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en', { maximumFractionDigits: 2 })
  const damage = Math.round(info.damage * (WEAPON_LEVEL[level - 1] ?? 1) * (1 + tune / 100) * 10) / 10
  const shots = info.shots ?? 1
  return (
    <>
      <Fact label={t(COLLECTION.rarity)}>{t(RARITIES[info.rarity].label)}</Fact>
      <Fact label={t(WEAPON.mount)}>{t(MOUNT_LABELS[info.mount])}</Fact>
      <Fact label={t(WEAPON.motion)}>{t(MOTION_LABELS[info.motion])}</Fact>
      <Fact label={t(WEAPON.damage)}>{damage === 0 ? t(WEAPON.none) : t(shots > 1 ? WEAPON.hits : WEAPON.hit, { damage: format(damage), every: format(info.every), shots })}</Fact>
      {damage > 0 && <Fact label={t(WEAPON.reach)}>{t(WEAPON.meters, { count: format(info.reach) })}</Fact>}
      {tune > 0 && <Fact label={t(GUESS_TEXT.tune)}>+{tune}%</Fact>}
      <Fact label={t(WEAPON.load)}>{info.weight}</Fact>
      <Fact label={t(WEAPON.pilot)}>
        {t(CLASSES[info.power].label)} ({t(COLLECTION.bonus, { percent: percentOf(WEAPON_MATCH) })})
      </Fact>
      <Fact label={t(WEAPON.torso)}>
        {t(SETS[info.paint].label)} ({t(COLLECTION.bonus, { percent: percentOf(WEAPON_AFFINITY) })})
      </Fact>
    </>
  )
}
