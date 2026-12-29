'use client'

import type { CSSProperties } from 'react'
import { pilotsOfPack, partWeights, weaponsOfPack, type PartPack, type PilotPack, type WeaponPack } from '@/data/packs'
import type { Pilot } from '@/data/pilots'
import { parsePartRef, type SetId } from '@/data/sets'
import type { SlotId } from '@/data/slots'
import type { GameText } from '@/data/text'
import { WEAPONS, type WeaponId } from '@/data/weapons'
import { useLang } from '@/i18n/use-lang'
import { POWER_COLORS } from '@/render/battle/effects'
import { GALAXIES } from '@/render/galaxy'
import { CREAM, INK } from '@/render/palette'
import { PartArt, WeaponArt } from './robot-art'
import { UniverseArt } from './universe-art'

interface LookInfo {
  readonly color: string
  readonly label: GameText
}

export interface UniverseLook extends LookInfo {
  readonly kind: 'universo'
  readonly id: PilotPack['id']
  /** Quem aparece saltando da galáxia: o do meio e os dos lados. */
  readonly pilots: readonly Pilot[]
}

export interface BoxLook extends LookInfo {
  readonly kind: 'caixa'
  /** Peça pintada na caixa. */
  readonly part?: { readonly set: SetId; readonly slot: SlotId }
  /** Ou a arma pintada nela. */
  readonly weapon?: WeaponId
}

export type PackLook = UniverseLook | BoxLook

const GENERAL_BOX = '#FFC01C'
const BOX_COLORS: Readonly<Record<PartPack['id'], string>> = {
  geral: GENERAL_BOX,
  ataque: POWER_COLORS.ataque,
  defesa: POWER_COLORS.resistencia,
  velocidade: POWER_COLORS.cura,
}

const favourites = (pilots: readonly Pilot[]) => [...pilots].sort((a, b) => b.favourites - a.favourites)

/** O Multiverso mostra três animes diferentes; os outros, os mais populares do poder. */
export function universeLook({ id, label }: PilotPack): UniverseLook {
  const ranked = favourites(pilotsOfPack(id))
  const faces = id === 'geral' ? ranked.filter((pilot, index) => ranked.findIndex(({ animeId }) => animeId === pilot.animeId) === index) : ranked
  return { kind: 'universo', id, color: GALAXIES[id].tones[2], label, pilots: faces.slice(0, 3) }
}

export function partPackLook(pack: PartPack): BoxLook {
  const best = [...partWeights(pack)].sort((a, b) => b.weight - a.weight).find(({ ref }) => parsePartRef(ref)?.slot === 'bracoDireito')
  const part = best && parsePartRef(best.ref)
  return { kind: 'caixa', color: BOX_COLORS[pack.id], label: pack.label, part: part ? { set: part.setId, slot: part.slot } : undefined }
}

const WEAPON_COLORS: Readonly<Record<WeaponPack['id'], string>> = { geral: '#FF5924', mao: POWER_COLORS.ataque, costas: POWER_COLORS.laser, base: POWER_COLORS.velocidade }

/** Cada caixa de armas mostra a lendária que pode sair dela ou, se não houver, uma épica. */
export function weaponPackLook({ id, label }: WeaponPack): BoxLook {
  const best = (['lendario', 'epico'] as const).flatMap((rarity) => weaponsOfPack(id).filter((weapon) => WEAPONS[weapon].rarity === rarity))
  return { kind: 'caixa', color: WEAPON_COLORS[id], label, weapon: best[0] }
}

export const cycleBoxLook = (label: GameText): BoxLook => ({ kind: 'caixa', color: '#53FFDF', label, part: { set: 'socorro', slot: 'cabeca' } })

const mix = (color: string, share: number, other: string): CSSProperties => ({ fill: `color-mix(in oklab, ${color} ${share}%, ${other})` })

function Crate({ color }: { color: string }) {
  return (
    <>
      <path d="M12 38h176v232H12z" style={mix(color, 72, INK)} stroke={INK} strokeWidth="6" />
      <path d="M15 41h24v226H15z" style={{ fill: color }} />
      <path d="M161 41h24v226h-24z" style={mix(color, 52, INK)} />
      <path d="M5 8h190v36H5z" style={{ fill: color }} stroke={INK} strokeWidth="6" />
      {Array.from({ length: 6 }, (_, index) => (
        <path key={index} d={`M${22 + index * 30} 11h14l-13 30H${9 + index * 30}z`} fill={INK} />
      ))}
      {[27, 173].flatMap((x) => [58, 252].map((y) => <circle key={`${x}-${y}`} cx={x} cy={y} r="5" fill={CREAM} stroke={INK} strokeWidth="3.5" />))}
    </>
  )
}

function Box({ look: { color, label, part, weapon }, className }: { look: BoxLook; className: string }) {
  const { t } = useLang()
  return (
    <span className={`relative block aspect-[5/7] ${className}`} style={{ containerType: 'inline-size' }}>
      <svg viewBox="0 0 200 280" aria-hidden="true" className="absolute inset-0 size-full overflow-visible" strokeLinejoin="round">
        <Crate color={color} />
      </svg>
      <span className="halftone absolute inset-x-[12%] top-[21%] bottom-[27%] flex items-center justify-center overflow-hidden rounded-[6%] border-[2.5cqw] border-ink">
        {part && <PartArt set={part.set} slot={part.slot} className="w-[88%]" />}
        {weapon && <WeaponArt id={weapon} className="w-[80%]" />}
      </span>
      <span className="absolute inset-x-[5%] bottom-[13.5%] flex h-[13%] items-center justify-center bg-ink text-center font-display text-[11.5cqw] leading-[0.95] text-white uppercase">
        {t(label)}
      </span>
    </span>
  )
}

/** Universo ou caixa, no traço do jogo. Os rostos são as imagens oficiais. */
export const PackArt = ({ look, className = '' }: { look: PackLook; className?: string }) =>
  look.kind === 'universo' ? <UniverseArt look={look} className={className} /> : <Box look={look} className={className} />

/** Recorte da tampa e do corpo, para a caixa se abrir em dois. */
export const halfOf = (half: 'tampa' | 'corpo'): CSSProperties => ({
  clipPath: `polygon(${half === 'tampa' ? '-10% -5%, 110% -5%' : '-10% 105%, 110% 105%'}, 110% 16.6%, -10% 16.6%)`,
})
