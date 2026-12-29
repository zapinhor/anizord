'use client'

import { useMemo, useState, type FormEvent } from 'react'
import { AUCTION_HOURS, RULES } from '@/data/economy'
import { AUCTIONS } from '@/i18n/market'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { Item } from '@/net/types'
import { filterItems, NO_FILTERS, sortStacks, type CardFilters } from '@/state/filters'
import { isFree, stacksOf } from '@/state/items'
import { act } from '@/state/session'
import { ErrorNote, Panel } from './bits'
import { Button } from './button'
import { CardFilterBar } from './card-filters'
import { ITEM_GRID, ItemCard } from './item-card'
import { Tabs } from './tabs'
import { TextField } from './text-field'
import { useAction } from './use-action'

type Hours = `${(typeof AUCTION_HOURS)[number]}`

export function AuctionForm({ items, onCreated }: { items: readonly Item[]; onCreated: () => void }) {
  const { t } = useLang()
  const { run, busy, error } = useAction()
  const [picked, setPicked] = useState<string | null>(null)
  const [price, setPrice] = useState('50')
  const [hours, setHours] = useState<Hours>('12')
  const [filters, setFilters] = useState<CardFilters>(NO_FILTERS)
  const stacks = useMemo(() => stacksOf(items.filter((item) => isFree(item) && !item.bound)), [items])
  const shown = useMemo(() => {
    const own = stacks.flatMap((stack) => stack.items)
    return sortStacks(stacksOf(filterItems(own, filters, [], t)), filters, items, t)
  }, [stacks, filters, items, t])
  const item = stacks.find(({ key }) => key === picked)?.top

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!item) return
    void run(async () => {
      await act(() => rpc('create_auction', { p_item: item.id, p_price: Number(price), p_hours: Number(hours) }))
      onCreated()
    })
  }

  return (
    <form onSubmit={submit} className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <Panel title={t(AUCTIONS.pick)} className="flex flex-col gap-3">
        {stacks.length === 0 ? (
          <p className="text-soft">{t(AUCTIONS.nothing)}</p>
        ) : (
          <>
            <CardFilterBar filters={filters} onChange={setFilters} without={['wished', 'used']} />
            <ul className={`${ITEM_GRID} max-h-[26rem] overflow-y-auto lg:max-h-none lg:overflow-visible`}>
              {shown.map(({ key, top, items: same }) => (
                <li key={key}>
                  <ItemCard item={top} count={same.length} selected={key === picked} onClick={() => setPicked(key === picked ? null : key)} />
                </li>
              ))}
            </ul>
          </>
        )}
      </Panel>
      <Panel className="flex flex-col gap-4 lg:sticky lg:top-6">
        <TextField
          label={t(AUCTIONS.price)}
          type="number"
          inputMode="numeric"
          min={RULES.auctionMinPrice}
          max={RULES.auctionMaxPrice}
          step={1}
          value={price}
          onChange={setPrice}
          required
        />
        <div className="flex flex-col gap-1">
          <span className="font-semibold">{t(AUCTIONS.hours)}</span>
          <Tabs label={t(AUCTIONS.hours)} value={hours} onChange={setHours} options={AUCTION_HOURS.map((count) => ({ id: `${count}` as Hours, label: `${count} h` }))} />
        </div>
        <p className="text-soft">{t(AUCTIONS.fee, { percent: RULES.auctionFeePercent })}</p>
        <ErrorNote error={error} />
        <Button type="submit" tone="gold" disabled={busy || !item}>
          {t(AUCTIONS.create)}
        </Button>
      </Panel>
    </form>
  )
}
