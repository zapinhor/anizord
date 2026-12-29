'use client'

import { useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { play } from '@/audio/engine'
import { coins } from '@/audio/sounds'
import type { PackRef } from '@/data/packs'
import { SHOP } from '@/i18n/collection'
import { NAV } from '@/i18n/ui'
import { WHEEL_TEXT } from '@/i18n/wheel'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { GameState } from '@/net/types'
import { act } from '@/state/session'
import { autoQueue } from '@/state/stock'
import { ErrorNote } from './bits'
import { Button } from './button'
import { openingOf, type Opening } from './opening'
import type { ScenePack } from './opening-packs'
import { OpeningScene } from './opening-scene'
import { PityBar } from './pity-bar'
import { Screen } from './screen'
import { lookOf, OFFERS, Shelf, type Offer } from './shop-offers'
import { StockPanel } from './shop-stock'
import { Tabs } from './tabs'
import { useAction } from './use-action'
import { WheelPanel } from './wheel-panel'

interface Result {
  readonly packs: readonly ScenePack[]
  readonly opening: Opening
  readonly round: number
}

function Shop({ game }: { game: GameState }) {
  const { t } = useLang()
  const { run, busy, error } = useAction()
  const linked = useSearchParams().get('aba') === 'roleta'
  const [view, setView] = useState<keyof typeof OFFERS | 'roleta'>(linked ? 'roleta' : 'pilotos')
  const [bought, setBought] = useState('')
  const [result, setResult] = useState<Result | null>(null)

  const buy = ({ ref, info }: Offer, count: number) =>
    run(async () => {
      await act(() => rpc('buy_packs', { p_kind: ref.kind, p_pack: ref.pack, p_count: count }))
      play(coins)
      setBought(t(SHOP.bought, { name: t(info.label), count }))
    })

  const open = (queue: readonly PackRef[]) => {
    const before = game.items
    return run(async () => {
      const { packs } = await act(() => rpc('open_packs', { p_packs: queue }))
      const opened = packs.map(({ items, ...ref }) => ({ look: lookOf(ref), items }))
      setResult((last) => ({ packs: opened, opening: openingOf(opened.flatMap(({ items }) => items), before), round: (last?.round ?? 0) + 1 }))
    })
  }

  const names = result ? [...new Set(result.packs.map(({ look }) => look.label))] : []
  const list = names.map((label) => {
    const count = result?.packs.filter(({ look }) => look.label === label).length ?? 0
    return count > 1 ? `${t(label)} ×${count}` : t(label)
  })
  const more = autoQueue(game.packs)
  return (
    <div className="flex flex-col gap-4">
      <StockPanel packs={game.packs} busy={busy} onOpen={open} />
      <ErrorNote error={error} />
      <p role="status" className="sr-only">
        {bought}
      </p>
      <Tabs
        label={t(NAV.shop)}
        value={view}
        onChange={setView}
        options={[
          { id: 'pilotos', label: t(SHOP.universes) },
          { id: 'pecas', label: t(SHOP.boxes) },
          { id: 'armas', label: t(SHOP.weapons) },
          { id: 'roleta', label: t(WHEEL_TEXT.tab) },
        ]}
      />
      {view === 'roleta' ? (
        <WheelPanel game={game} linked={linked} />
      ) : (
        <>
          <PityBar count={game.player.pity} />
          <Shelf key={view} offers={OFFERS[view]} game={game} busy={busy} buy={buy} />
        </>
      )}
      {result && (
        <OpeningScene
          key={result.round}
          title={result.packs.length > 1 ? t(SHOP.openedCount, { count: result.packs.length }) : (list[0] ?? '')}
          note={result.packs.length > 1 ? list.join(', ') : undefined}
          wrapped={result}
          opening={result.opening}
          onClose={() => setResult(null)}
        >
          <ErrorNote error={error} />
          {more.length > 0 && (
            <Button tone="gold" disabled={busy} onClick={() => void open(more)}>
              {t(SHOP.openMore, { count: more.length })}
            </Button>
          )}
        </OpeningScene>
      )}
    </div>
  )
}

export function ShopScreen() {
  const { t } = useLang()
  return (
    <Screen title={t(NAV.shop)} account>
      {({ game }) => <Shop game={game} />}
    </Screen>
  )
}
