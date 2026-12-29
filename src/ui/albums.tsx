'use client'

import { RULES } from '@/data/economy'
import { RARITIES } from '@/data/rarities'
import { SETS } from '@/data/sets'
import { SLOT_IDS, SLOT_LABELS } from '@/data/slots'
import { COLLECTION } from '@/i18n/collection'
import { ALBUM } from '@/i18n/systems'
import { UI } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import type { CardRef, Item } from '@/net/types'
import { setAlbums, universeAlbums, type Album } from '@/state/bonus'
import { LevelTag } from './card-shell'
import { ClassIcon } from './class-icon'
import { Medal } from './medal'
import { AnimeBanner, PilotPhoto } from './pilot-photo'
import { PartArt } from './robot-art'

interface AlbumsProps {
  readonly items: readonly Item[]
  readonly onOpen: (card: CardRef) => void
}

/** Medalha, quantas faltam e o bônus em moedas. */
function AlbumFooter({ album, prize }: { album: Album; prize: number }) {
  const { t } = useLang()
  return (
    <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
      <Medal id={album.medal} />
      <span className={album.bonus > 0 ? 'font-bold text-energy' : 'text-soft'}>{album.bonus > 0 ? t(ALBUM.bonus, { count: album.bonus }) : t(ALBUM.promise, { count: prize })}</span>
    </div>
  )
}

function Progress({ album }: { album: Album }) {
  const { t } = useLang()
  const total = album.levels.length
  return (
    <span className={`shrink-0 rounded-full px-3 py-0.5 font-bold tabular-nums ${album.owned === total ? 'bg-energy text-ink' : 'bg-night text-cream'}`}>
      {album.owned === total ? t(COLLECTION.complete) : t(COLLECTION.owned, { count: album.owned, total })}
    </span>
  )
}

export function SetList({ items, onOpen }: AlbumsProps) {
  const { t } = useLang()
  return (
    <>
      <p className="text-soft">{t(ALBUM.grow)}</p>
      <ul className="grid gap-4 lg:grid-cols-2">
        {setAlbums(items).map((album) => (
          <li key={album.set} className="panel flex flex-col gap-3 p-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-display text-2xl">
                <ClassIcon id={SETS[album.set].power} />
                {t(SETS[album.set].label)}
              </h2>
              <Progress album={album} />
            </div>
            <ul className="grid grid-cols-5 gap-2">
              {SLOT_IDS.map((slot, index) => {
                const level = album.levels[index] ?? 0
                return (
                  <li key={slot}>
                    <button type="button" onClick={() => onOpen({ kind: 'peca', ref: `${album.set}:${slot}` })} className="flex h-full w-full cursor-pointer flex-col items-center gap-1 rounded-lg text-center">
                      <span className={`halftone flex aspect-square w-full items-center justify-center rounded-lg ${level > 0 ? '' : 'opacity-30 grayscale'}`}>
                        <PartArt set={album.set} slot={slot} className="max-h-full w-auto p-1" />
                      </span>
                      <span className="text-sm leading-tight">{t(SLOT_LABELS[slot])}</span>
                      <span className={`mt-auto text-sm font-bold ${level > 0 ? 'text-gold' : 'text-soft'}`}>{level > 0 ? t(UI.level, { level }) : t(COLLECTION.missing)}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
            <p className="text-soft">{t(COLLECTION.halfBonus, { bonus: t(SETS[album.set].bonusText) })}</p>
            <AlbumFooter album={album} prize={RULES.setBonus} />
          </li>
        ))}
      </ul>
    </>
  )
}

export function UniverseList({ items, onOpen }: AlbumsProps) {
  const { t } = useLang()
  return (
    <>
      <p className="text-soft">{t(ALBUM.grow)}</p>
      <ul className="grid gap-4 lg:grid-cols-2">
        {universeAlbums(items).map((album) => (
          <li key={album.id} className="panel flex flex-col gap-3 overflow-hidden p-4">
            {album.pilots[0] && <AnimeBanner src={album.pilots[0].animeImage} className="-mx-4 -mt-4 h-24 w-[calc(100%+2rem)] max-w-none border-b-3 border-night" />}
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-2xl leading-tight">{album.label}</h2>
              <Progress album={album} />
            </div>
            <ul>
              {album.pilots.map((pilot, index) => {
                const level = album.levels[index] ?? 0
                return (
                  <li key={pilot.id} className="border-t-2 border-night">
                    <button type="button" onClick={() => onOpen({ kind: 'piloto', ref: String(pilot.id) })} className="flex min-h-11 w-full cursor-pointer items-center gap-3 py-1 text-left hover:bg-ink/40">
                      <PilotPhoto pilot={pilot} className={`size-14 shrink-0 rounded-lg ${level > 0 ? '' : 'opacity-45 grayscale'}`} />
                      <span className={`flex-1 leading-tight font-bold ${level > 0 ? '' : 'text-soft'}`}>
                        {pilot.name} <span className="font-medium text-soft">{t(RARITIES[pilot.rarity].label)}</span>
                      </span>
                      {level > 0 ? <LevelTag item={{ kind: 'piloto', ref: String(pilot.id), level }} /> : <span className="text-soft">{t(COLLECTION.missing)}</span>}
                    </button>
                  </li>
                )
              })}
            </ul>
            <AlbumFooter album={album} prize={RULES.universeBonus} />
          </li>
        ))}
      </ul>
    </>
  )
}
