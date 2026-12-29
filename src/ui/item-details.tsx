'use client'

import { bestSlotOf } from '@/data/affinity'
import { CLASSES } from '@/data/classes'
import { RULES } from '@/data/economy'
import { EDITIONS } from '@/data/editions'
import { MATCH_BONUS, MAX_LEVEL, ROMAN } from '@/data/levels'
import { kitFor } from '@/data/kits'
import { RARITIES } from '@/data/rarities'
import { SET_IDS, SETS, STAT_IDS, STAT_LABELS } from '@/data/sets'
import { SLOT_LABELS } from '@/data/slots'
import { partStats } from '@/game/parts'
import { COLLECTION } from '@/i18n/collection'
import { EDITION } from '@/i18n/editions'
import { PACKS } from '@/i18n/packs'
import { CARD } from '@/i18n/systems'
import { NAV, UI } from '@/i18n/ui'
import { KIT_TEXT } from '@/i18n/upgrades'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { Item } from '@/net/types'
import { incomeOf, isFree, knownOf, nameOf } from '@/state/items'
import { act, useSession } from '@/state/session'
import { Dialog, ErrorNote } from './bits'
import { Button, LinkButton } from './button'
import { CardMarket } from './card-market'
import { Fact, percentOf } from './fact'
import { ItemFace } from './item-card'
import { useAction } from './use-action'
import { WeaponFacts } from './weapon-facts'

/** Trava ou destrava todas as cópias iguais de uma vez. */
function LockButton({ items }: { items: readonly Item[] }) {
  const { t } = useLang()
  const { run, busy, error } = useAction()
  const locked = items.every((item) => item.locked)
  const change = () =>
    void run(() =>
      act(async () => {
        for (const item of items) if (item.locked === locked) await rpc('set_lock', { p_item: item.id, p_locked: !locked })
      }),
    )
  return (
    <div className="flex flex-col gap-2">
      <ErrorNote error={error} />
      <Button tone={locked ? 'gold' : 'plain'} disabled={busy} onClick={change} className="self-start">
        {t(locked ? CARD.unlock : CARD.lock)}
      </Button>
      <p className="text-soft">{t(CARD.lockNote)}</p>
    </div>
  )
}

interface ItemDetailsProps {
  readonly card: Pick<Item, 'kind' | 'ref'>
  /** Cópias iguais, do mesmo nível. Vazio quando a pessoa ainda não tem a carta. */
  readonly items: readonly Item[]
  readonly onClose: () => void
}

export function ItemDetails({ card, items, onClose }: ItemDetailsProps) {
  const { t } = useLang()
  const { phase } = useSession()
  const top: Pick<Item, 'kind' | 'ref' | 'level' | 'special' | 'edition' | 'tune'> = items[0] ?? { ...card, level: 1 }
  const lockable = items.filter(({ busy, bound }) => busy !== 'leilao' && !bound)
  const known = knownOf(top)
  if (!known) return null
  const free = items.filter(isFree)
  const power = known.kind === 'piloto' ? SET_IDS.find((set) => SETS[set].power === known.pilot.classId) : undefined
  const kit = phase === 'conta' && items.length > 0 ? kitFor(top.kind, top.ref) : null
  const stats = known.kind === 'peca' ? partStats({ set: known.set, level: top.level }) : {}
  return (
    <Dialog title={t(nameOf(top))} onClose={onClose}>
      <div className="grid gap-5 sm:grid-cols-[12rem_minmax(0,1fr)]">
        <div className="mx-auto w-44 self-start sm:w-full">
          <ItemFace item={top} count={items.length} note={items.length === 0 ? t(CARD.notOwned) : undefined} />
        </div>
        <div className="flex flex-col gap-4">
          <dl>
            {known.kind === 'piloto' ? (
              <>
                <Fact label={t(COLLECTION.rarity)}>{t(RARITIES[known.pilot.rarity].label)}</Fact>
                <Fact label={t(COLLECTION.anime)}>{known.pilot.animeName}</Fact>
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
            ) : known.kind === 'peca' ? (
              <>
                <Fact label={t(COLLECTION.stats)}>
                  {STAT_IDS.flatMap((id) => (stats[id] ? [`${t(STAT_LABELS[id])} ${t(COLLECTION.bonus, { percent: percentOf(stats[id]) })}`] : [])).join(', ')}
                </Fact>
                {top.tune ? <Fact label={t(KIT_TEXT.upgrade)}>+{top.tune}%</Fact> : null}
                <Fact label={t(COLLECTION.setBonus)}>{t(SETS[known.set].bonusText)}</Fact>
                <Fact label={t(COLLECTION.matches)}>
                  {t(CLASSES[SETS[known.set].power].label)} ({t(COLLECTION.bonus, { percent: percentOf(MATCH_BONUS.power) })})
                </Fact>
              </>
            ) : known.kind === 'arma' ? (
              <WeaponFacts info={known.info} level={top.level} tune={top.tune} />
            ) : null}
            {known.kind !== 'coringa' && <Fact label={t(top.edition ? COLLECTION.ownIncome : COLLECTION.incomeLabel)}>{t(COLLECTION.incomeValue, { count: incomeOf(top) })}</Fact>}
          </dl>
          {top.special && <p>{t(PACKS.specialNote, { count: RULES.specialIncome })}</p>}
          {top.edition && <p>{t(EDITION.note, { name: t(EDITIONS[top.edition].label), level: ROMAN[top.level - 1] ?? top.level })}</p>}
          {known.kind === 'coringa' && (
            <p>
              {known.edition
                ? t(EDITION.jokerText, {
                    level: ROMAN[EDITIONS[known.edition].level - 1] ?? '',
                    name: t(EDITIONS[known.edition].label),
                    pilot: EDITIONS[known.edition].pilotIncome,
                    part: EDITIONS[known.edition].partIncome,
                  })
                : `${t(PACKS.jokerText)} ${t(PACKS.jokerRule, { max: MAX_LEVEL - 1 })}`}
            </p>
          )}
          {known.kind === 'arma' && <p>{t(known.info.text)}</p>}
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
            {items.length > 0 && known.kind !== 'coringa' && <LinkButton href="/oficina/">{t(NAV.workshop)}</LinkButton>}
            {kit && (top.tune ?? 0) < RULES.maxTune && (
              <LinkButton href={`/kits/?kit=${kit}`} tone="gold">
                {t(KIT_TEXT.use)}
              </LinkButton>
            )}
            {((free.length > 1 && !top.edition && top.level < MAX_LEVEL) || known.kind === 'coringa') && (
              <LinkButton href="/fundir/" tone="energy">
                {t(NAV.fuse)}
              </LinkButton>
            )}
          </div>
          {phase === 'conta' && lockable.length > 0 && <LockButton items={lockable} />}
        </div>
      </div>
      {phase === 'conta' && card.kind !== 'coringa' && (
        <div className="mt-5">
          <CardMarket card={{ kind: card.kind, ref: card.ref }} />
        </div>
      )}
    </Dialog>
  )
}
