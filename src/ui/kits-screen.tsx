'use client'

import { useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { play } from '@/audio/engine'
import { clang, purchase } from '@/audio/sounds'
import { RULES } from '@/data/economy'
import { isKitId, KIT_IDS, kitFor, KITS, type KitId } from '@/data/kits'
import { NAV } from '@/i18n/ui'
import { KIT_TEXT } from '@/i18n/upgrades'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { GameState, Item } from '@/net/types'
import { nameOf, stacksOf } from '@/state/items'
import { act } from '@/state/session'
import { Coins, ErrorNote } from './bits'
import { Button } from './button'
import { ITEM_GRID, ItemCard } from './item-card'
import { KitArt } from './kit-art'
import { Screen } from './screen'
import { useAction } from './use-action'

/** Quantos kits faltam para a carta chegar ao limite. */
const missing = ({ tune = 0 }: Item) => Math.ceil((RULES.maxTune - tune) / RULES.kitStep)

function KitBox({ kit, game, chosen, busy, onChoose, onBuy }: { kit: KitId; game: GameState; chosen: boolean; busy: boolean; onChoose: () => void; onBuy: () => void }) {
  const { t } = useLang()
  const { label, text } = KITS[kit]
  return (
    <li className={`panel flex overflow-hidden sm:flex-col ${chosen ? 'outline-4 outline-gold' : ''}`}>
      <div className="halftone flex w-28 shrink-0 items-center justify-center border-r-3 border-night p-3 sm:w-auto sm:border-r-0 sm:border-b-3">
        <KitArt kit={kit} className="w-full sm:w-28" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2 p-3">
        <h2 className="font-display text-2xl leading-tight">{t(label)}</h2>
        <p className="flex-1 text-soft">{t(text)}</p>
        <p className="text-lg font-bold tabular-nums">{t(KIT_TEXT.have, { count: game.kits[kit] ?? 0 })}</p>
        <Button tone={chosen ? 'gold' : 'flame'} aria-pressed={chosen} onClick={onChoose}>
          {t(chosen ? KIT_TEXT.chosen : KIT_TEXT.choose)}
        </Button>
        <Button tone="plain" disabled={busy || game.kitsLeft < 1 || game.player.coins < RULES.kitPrice} onClick={onBuy}>
          {t(KIT_TEXT.buy)} <Coins amount={RULES.kitPrice} />
        </Button>
      </div>
    </li>
  )
}

function Kits({ game }: { game: GameState }) {
  const { t } = useLang()
  const wanted = useSearchParams().get('kit')
  const [kit, setKit] = useState<KitId>(isKitId(wanted) ? wanted : 'ataque')
  const [picked, setPicked] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const { run, busy, error } = useAction()
  const have = game.kits[kit] ?? 0
  const usable = game.items.filter((item) => kitFor(item.kind, item.ref) === kit && item.busy !== 'leilao' && (item.tune ?? 0) < RULES.maxTune)
  const stacks = stacksOf(usable)
  const item = usable.find(({ id }) => id === picked)
  const most = item ? Math.min(have, missing(item)) : 0

  const choose = (next: KitId) => {
    setKit(next)
    setPicked(null)
    setNote(null)
  }
  const buy = (which: KitId) =>
    void run(async () => {
      await act(() => rpc('buy_kits', { p_kit: which, p_count: 1 }))
      play(purchase)
      setNote(null)
    })
  const use = (target: Item, count: number) =>
    void run(async () => {
      const { tune } = await act(() => rpc('use_kits', { p_item: target.id, p_count: count }))
      play(clang)
      setNote(t(KIT_TEXT.done, { name: t(nameOf(target)), tune }))
    })

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <p>{t(KIT_TEXT.intro, { step: RULES.kitStep, max: RULES.maxTune })}</p>
        <p className="text-soft">{t(KIT_TEXT.sources)}</p>
        <p className="font-bold">{t(KIT_TEXT.left, { count: game.kitsLeft, total: RULES.kitsPerDay })}</p>
      </div>
      <ErrorNote error={error} />
      <ul className="grid gap-4 sm:grid-cols-3">
        {KIT_IDS.map((id) => (
          <KitBox key={id} kit={id} game={game} chosen={id === kit} busy={busy} onChoose={() => choose(id)} onBuy={() => buy(id)} />
        ))}
      </ul>
      <section className="flex flex-col gap-3">
        <h2 className="font-display text-3xl">{t(KIT_TEXT.which)}</h2>
        <p role="status" className={note ? 'prize-pop w-fit rounded-xl border-3 border-night bg-energy px-4 py-1 text-lg font-bold text-ink' : 'hidden'}>
          {note}
        </p>
        {stacks.length === 0 ? (
          <p className="text-soft">{t(KIT_TEXT.none)}</p>
        ) : (
          <ul className={ITEM_GRID}>
            {stacks.map(({ key, items, top }) => (
              <li key={key}>
                <ItemCard item={items.find(({ id }) => id === picked) ?? top} count={items.length} selected={items.some(({ id }) => id === picked)} onClick={() => setPicked((items.find(({ busy: use }) => use === 'robo') ?? top).id)} />
              </li>
            ))}
          </ul>
        )}
      </section>
      {item && (
        <div className="sticky bottom-20 z-10 flex flex-wrap justify-center gap-3 self-center rounded-2xl border-3 border-night bg-panel p-3 lg:bottom-4">
          {have === 0 ? (
            <p className="font-bold">{t(KIT_TEXT.empty)}</p>
          ) : (
            <>
              <Button tone="gold" disabled={busy} onClick={() => use(item, 1)}>
                {t(KIT_TEXT.useOne)}
              </Button>
              {most > 1 && (
                <Button tone="energy" disabled={busy} onClick={() => use(item, most)}>
                  {t(KIT_TEXT.useMany, { count: most })}
                </Button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

export function KitsScreen() {
  const { t } = useLang()
  return (
    <Screen title={t(NAV.kits)} account>
      {({ game }) => <Kits game={game} />}
    </Screen>
  )
}
