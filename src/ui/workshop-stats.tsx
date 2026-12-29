'use client'

import { ANIMES } from '@/data/animes'
import { SETS } from '@/data/sets'
import type { GameText } from '@/data/text'
import { activeSets } from '@/game/parts'
import { buildProfile, type CombatProfile } from '@/game/profile'
import { crewOf, type RobotBuild } from '@/game/robot'
import { animeSync, hasTotalChaos } from '@/game/synergy'
import { WORKSHOP } from '@/i18n/workshop'
import { useLang } from '@/i18n/use-lang'
import { Panel } from './bits'
import { percentOf } from './fact'
import { WeaponLine } from './weapon-note'

interface Row {
  readonly label: GameText
  readonly value: (profile: CombatProfile) => number
  readonly unit: string
}

const ROWS: readonly Row[] = [
  { label: WORKSHOP.hull, value: ({ maxHp }) => maxHp, unit: '' },
  { label: WORKSHOP.attack, value: ({ attack }) => attack, unit: '' },
  { label: WORKSHOP.guard, value: ({ reduction }) => percentOf(reduction), unit: '%' },
  { label: WORKSHOP.power, value: ({ damage }) => percentOf(damage), unit: '%' },
  { label: WORKSHOP.aim, value: ({ accuracy }) => percentOf(accuracy), unit: '%' },
  { label: WORKSHOP.dodge, value: ({ dodge }) => percentOf(dodge), unit: '%' },
  { label: WORKSHOP.speed, value: ({ speed }) => Math.round(speed * 10) / 10, unit: ' m/s' },
  { label: WORKSHOP.tempo, value: ({ haste }) => percentOf(haste), unit: '%' },
  { label: WORKSHOP.charge, value: ({ fusionRate }) => percentOf(fusionRate), unit: '%' },
]

/** Números da montagem, com a diferença para o robô que está salvo. */
export function WorkshopStats({ build, saved }: { build: RobotBuild; saved: RobotBuild | null }) {
  const { t, lang } = useLang()
  const crew = crewOf(build)
  if (!crew) return null
  const profile = buildProfile(build)
  const before = saved ? buildProfile(saved) : profile
  const format = (value: number) => value.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en', { maximumFractionDigits: 1 })
  const sync = animeSync(crew)
  const bonuses = [
    ...activeSets(build.parts).map(({ set, share }) => t(share === 1 ? WORKSHOP.setFull : WORKSHOP.setHalf, { name: t(SETS[set].label), bonus: t(SETS[set].bonusText) })),
    ...(sync ? [t(WORKSHOP.sync, { name: ANIMES.find(({ id }) => id === sync.animeId)?.label ?? '', percent: `+${percentOf(sync.bonus)}` })] : []),
    ...(hasTotalChaos(crew) ? [t(WORKSHOP.chaos)] : []),
    ...profile.rivalries.map(({ slots }) => t(WORKSHOP.rivals, { a: crew[slots[0]].name, b: crew[slots[1]].name })),
  ]
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Panel title={t(WORKSHOP.numbers)}>
        <dl className="mt-2 grid grid-cols-2 gap-x-6">
          {ROWS.map(({ label, value, unit }) => {
            const now = value(profile)
            const change = Math.round((now - value(before)) * 10) / 10
            return (
              <div key={label.pt} className="flex items-baseline justify-between gap-2 border-b-2 border-night py-1.5">
                <dt className="text-soft">{t(label)}</dt>
                <dd className="font-bold tabular-nums">
                  {change !== 0 && (
                    <span className={`mr-2 text-sm ${change > 0 ? 'text-energy' : 'text-alert'}`}>
                      {change > 0 ? '+' : ''}
                      {format(change)}
                    </span>
                  )}
                  {format(now)}
                  {unit}
                </dd>
              </div>
            )
          })}
        </dl>
      </Panel>
      <Panel title={t(WORKSHOP.bonuses)}>
        {bonuses.length > 0 ? (
          <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
            {bonuses.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-soft">{t(WORKSHOP.noBonuses)}</p>
        )}
        <h3 className="mt-4 text-lg font-bold">{t(WORKSHOP.weapons)}</h3>
        <ul className="flex flex-col gap-1">
          {profile.weapons.map((weapon) => (
            <li key={weapon.slot}>
              <WeaponLine weapon={weapon} pilot={crew[weapon.slot].classId} torso={build.parts.tronco.set} />
            </li>
          ))}
        </ul>
        <p className="mt-3">
          {t(WORKSHOP.fusion)}: {t(profile.fusionName)}.
        </p>
      </Panel>
    </div>
  )
}
