'use client'

import type { ReactNode } from 'react'
import { EDITIONS, isEdition, type EditionId } from '@/data/editions'
import { ROMAN } from '@/data/levels'
import { RARITIES, type RarityId } from '@/data/rarities'
import { SETS } from '@/data/sets'
import { SLOT_LABELS } from '@/data/slots'
import { MOUNT_LABELS } from '@/data/weapons'
import { EDITION } from '@/i18n/editions'
import { PACKS } from '@/i18n/packs'
import { UI } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import type { Item } from '@/net/types'
import { effectSvg } from '@/render/card-effect'
import { FRAME_COLORS, frameSvg, type FrameId } from '@/render/card-frame'
import { rarityOf, type Known } from '@/state/items'
import { JokerArt } from './joker-art'
import { PilotPhoto } from './pilot-photo'
import { PartArt, WeaponArt } from './robot-art'
import { svgUrl } from './svg-url'

export type Faced = Pick<Item, 'kind' | 'ref' | 'level'> & Partial<Pick<Item, 'special' | 'edition' | 'tune'>>

const RARITY_BAND: Readonly<Record<RarityId, string>> = { comum: 'bg-comum', raro: 'bg-raro', epico: 'bg-epico', lendario: 'bg-lendario' }

/** Moldura do nível, da especial ou do coringa. O coringa de uma especial já usa a moldura dela. */
export function frameOf({ kind, ref, level, edition }: Faced): FrameId {
  if (kind === 'coringa') return isEdition(ref) ? ref : 'coringa'
  return edition ?? (Math.min(5, Math.max(1, level)) as 1 | 2 | 3 | 4 | 5)
}

/** "NV III", só "III" em carta estreita, ou "S" nas especiais: elas não têm nível. */
export function LevelTag({ item, className = '' }: { item: Faced; className?: string }) {
  const { t } = useLang()
  if (item.kind === 'coringa') return null
  const { base, light } = FRAME_COLORS[frameOf(item)]
  return (
    <span className={`inline-flex items-center rounded-md border-2 border-ink px-[0.4em] leading-snug font-bold whitespace-nowrap text-ink ${className}`} style={{ background: item.edition ? light : base }}>
      <span className="sr-only">{item.edition ? t(EDITIONS[item.edition].label) : t(UI.level, { level: item.level })}</span>
      <span aria-hidden="true">
        {!item.edition && <span className="hidden @[7.5rem]:inline">{t(EDITION.lv)} </span>}
        {item.edition ? 'S' : (ROMAN[item.level - 1] ?? item.level)}
      </span>
    </span>
  )
}

const PHOTO: Readonly<Record<EditionId, string>> = {
  aurora: 'saturate-125',
  blindada: 'grayscale contrast-125',
  magma: 'grayscale contrast-150 brightness-110',
  eclipse: 'grayscale contrast-150 invert',
}
const LIGHTS: Readonly<Record<EditionId, string>> = { aurora: 'tint-aurora-light', blindada: 'tint-blindada-light', magma: 'tint-magma-light', eclipse: 'tint-eclipse-light' }
const SHADOWS: Readonly<Record<EditionId, string>> = { aurora: 'tint-aurora-dark', blindada: 'tint-blindada-dark', magma: 'tint-magma-dark', eclipse: 'tint-eclipse-dark' }
const MOTION: Readonly<Record<EditionId, string>> = { aurora: 'edition-aurora', blindada: '', magma: 'edition-magma', eclipse: 'edition-eclipse' }
const STAGE: Readonly<Record<EditionId, string>> = { aurora: 'bg-[#D5F7F0]', blindada: 'bg-[#DCE5F0]', magma: 'bg-[#FFD38A]', eclipse: 'bg-[#E7C6FF]' }

function Art({ item, known }: { item: Faced; known: Known }) {
  const edition = known.kind === 'coringa' ? known.edition : item.edition
  return (
    <span className={`relative isolate flow-root size-full ${edition ? STAGE[edition] : 'halftone'}`}>
      {known.kind === 'coringa' && <JokerArt edition={known.edition} className="absolute inset-0 size-full pb-[20%]" />}
      {known.kind === 'peca' && <PartArt set={known.set} slot={known.slot} edition={edition} className="relative mx-auto mt-[14%] w-[88%]" />}
      {known.kind === 'arma' && <WeaponArt id={known.id} edition={edition} className="relative mx-auto mt-[25%] w-[84%]" />}
      {known.kind === 'piloto' && <PilotPhoto pilot={known.pilot} className={`size-full ${edition ? PHOTO[edition] : ''}`} />}
      {/* Só muda a cor da foto: a imagem oficial não é redesenhada. */}
      {known.kind === 'piloto' && edition && (
        <>
          <span aria-hidden="true" className={`absolute inset-0 ${LIGHTS[edition]}`} />
          <span aria-hidden="true" className={`absolute inset-0 ${SHADOWS[edition]}`} />
        </>
      )}
      {edition && <span aria-hidden="true" className={`absolute inset-0 bg-size-[100%_100%] ${MOTION[edition]}`} style={{ backgroundImage: svgUrl(`efeito:${edition}`, () => effectSvg(edition)) }} />}
    </span>
  )
}

interface CardShellProps {
  readonly item: Faced
  readonly known: Known
  /** Avisos por cima da carta: novo, quantos iguais, trava. */
  readonly children?: ReactNode
}

/** A carta do jogo: arte na janela, moldura do nível por cima e nome embaixo. Os textos crescem com a largura dela. */
export function CardShell({ item, known, children }: CardShellProps) {
  const { t } = useLang()
  const frame = frameOf(item)
  const colors = FRAME_COLORS[frame]
  const edition = known.kind === 'coringa' ? known.edition : item.edition
  const rarity = rarityOf(known)
  const [title, detail] =
    known.kind === 'piloto'
      ? [known.pilot.name, known.pilot.animeLabel]
      : known.kind === 'peca'
        ? [t(SLOT_LABELS[known.slot]), t(SETS[known.set].label)]
        : known.kind === 'arma'
          ? [t(known.info.label), t(MOUNT_LABELS[known.info.mount])]
          : [t(PACKS.joker), known.edition ? t(EDITION.fits, { level: ROMAN[EDITIONS[known.edition].level - 1] ?? '' }) : t(PACKS.jokerShort)]
  const tag = edition ? t(EDITIONS[edition].label) : item.special ? t(PACKS.special) : null
  return (
    <span className="@container relative block aspect-[2/3] w-full text-left">
      <span className="absolute inset-x-[6%] inset-y-[4%] overflow-hidden rounded-[4cqw] bg-ink">
        <Art item={item} known={known} />
        {item.special && !edition && <span aria-hidden="true" className="foil absolute inset-0" />}
        <span className="absolute inset-x-0 bottom-0 flex min-h-[21%] flex-col justify-center border-t-3 bg-ink pt-[2cqw] pr-[5cqw] pl-[8cqw] pb-[4cqw] text-white" style={{ borderColor: edition ? colors.light : colors.base }}>
          <span className="hidden text-[clamp(0.8rem,9.5cqw,1.6rem)] leading-[1.05] font-bold @[4.5rem]:line-clamp-2">{title}</span>
          <span className="hidden truncate text-[clamp(0.875rem,7.5cqw,1.15rem)] leading-tight text-soft @[8rem]:block">{detail}</span>
        </span>
      </span>
      <span aria-hidden="true" className="pointer-events-none absolute -inset-x-[6%] -inset-y-[4%] bg-size-[100%_100%]" style={{ backgroundImage: svgUrl(`moldura:${frame}`, () => frameSvg(frame)) }} />
      <span className={`absolute top-[7%] left-[9%] flex ${known.kind === 'coringa' ? 'max-w-[82%]' : edition ? 'max-w-[64%]' : 'max-w-[62%] @[7.5rem]:max-w-[54%]'} flex-col items-start gap-[1cqw] text-[clamp(0.75rem,7.5cqw,1.1rem)] leading-snug font-bold text-ink`}>
        {rarity && <span className={`hidden max-w-full truncate rounded-md border-2 border-ink px-[0.4em] @[5.6rem]:block ${RARITY_BAND[rarity]}`}>{t(RARITIES[rarity].label)}</span>}
        {tag && (
          <span className={`max-w-full truncate rounded-md border-2 border-ink px-[0.4em] ${known.kind === 'coringa' ? '' : 'hidden @[5.6rem]:block'}`} style={{ background: edition ? colors.light : 'var(--color-energy)' }}>
            {tag}
          </span>
        )}
        {item.tune ? <span className="rounded-md border-2 border-ink bg-gold px-[0.4em] tabular-nums">+{item.tune}%</span> : null}
      </span>
      <LevelTag item={item} className="absolute top-[7%] right-[9%] text-[clamp(0.75rem,7.5cqw,1.1rem)]" />
      {children}
    </span>
  )
}
