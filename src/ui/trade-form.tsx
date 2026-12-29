'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { RULES } from '@/data/economy'
import type { StickerId } from '@/data/stickers'
import { TRADES } from '@/i18n/market'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { CardRef, Item, Offer, OtherPlayer } from '@/net/types'
import { filterItems, NO_FILTERS, sortStacks, type CardFilters } from '@/state/filters'
import { incomeSum, isFree, stacksOf } from '@/state/items'
import { act, useSession } from '@/state/session'
import { ErrorNote, Panel } from './bits'
import { Button } from './button'
import { CardFilterBar } from './card-filters'
import { ItemCard } from './item-card'
import { StickerPicker } from './sticker'
import { TextField } from './text-field'
import { useAction } from './use-action'

interface PickListProps {
  readonly title: string
  readonly items: readonly Item[]
  /** Desejos de quem vai receber estes itens, e o que escrever neles. */
  readonly wishes: readonly CardRef[]
  readonly wishLabel: string
  readonly picked: readonly string[]
  readonly onChange: (ids: readonly string[]) => void
}

function PickList({ title, items, wishes, wishLabel, picked, onChange }: PickListProps) {
  const { t } = useLang()
  const [filters, setFilters] = useState<CardFilters>(NO_FILTERS)
  // A carta já escolhida continua à vista mesmo fora do filtro, para dar para tirar.
  const stacks = useMemo(() => {
    const kept = new Set(filterItems(items, filters, wishes, t).map(({ id }) => id))
    return sortStacks(stacksOf(items.filter(({ id }) => kept.has(id) || picked.includes(id))), filters, items, t)
  }, [items, filters, wishes, picked, t])
  return (
    <Panel title={`${title} (${picked.length}/${RULES.maxItemsPerSide})`} className="flex flex-col gap-3">
      {picked.length > 0 && <p className="font-bold text-gold">{t(TRADES.perCycle, { count: incomeSum(items.filter(({ id }) => picked.includes(id))) })}</p>}
      {items.length === 0 ? (
        <p className="text-soft">{t(TRADES.nothing)}</p>
      ) : (
        <>
          <CardFilterBar filters={filters} onChange={setFilters} without={['locked', 'used']} />
          <ul className="grid max-h-[32rem] grid-cols-2 gap-x-5 gap-y-6 overflow-y-auto p-3 sm:grid-cols-3">
            {stacks.flatMap((stack) =>
              stack.items.map((item) => {
                const selected = picked.includes(item.id)
                return (
                  <li key={item.id}>
                    <ItemCard
                      item={item}
                      note={wishes.some(({ kind, ref }) => kind === item.kind && ref === item.ref) ? wishLabel : undefined}
                      selected={selected}
                      disabled={!selected && picked.length >= RULES.maxItemsPerSide}
                      onClick={() => onChange(selected ? picked.filter((id) => id !== item.id) : [...picked, item.id])}
                    />
                  </li>
                )
              }),
            )}
          </ul>
        </>
      )}
    </Panel>
  )
}

interface TradeFormProps {
  readonly items: readonly Item[]
  readonly partner: string
  /** Proposta que está sendo respondida: começa com os mesmos itens. */
  readonly counter: Offer | null
  readonly onSent: (name: string) => void
}

/** Monta uma proposta: procura o outro piloto e escolhe itens dos dois lados. */
export function TradeForm({ items, partner, counter, onSent }: TradeFormProps) {
  const { t } = useLang()
  const { game } = useSession()
  const { run, busy, error } = useAction()
  const [name, setName] = useState(partner)
  const [other, setOther] = useState<OtherPlayer | null>(null)
  const [give, setGive] = useState<readonly string[]>([])
  const [want, setWant] = useState<readonly string[]>([])
  const [sticker, setSticker] = useState<StickerId | null>(null)

  const mine = items.filter((item) => isFree(item) && !item.bound)

  const search = (who: string) =>
    run(async () => {
      setOther(null)
      setWant([])
      const found = await rpc('view_player', { p_name: who })
      setOther(found)
      if (counter) {
        setGive(counter.give.flatMap(({ id }) => (mine.some((item) => item.id === id) ? [id] : [])))
        setWant(counter.get.flatMap(({ id }) => (found.items.some((item) => item.id === id) ? [id] : [])))
      }
    })
  useEffect(() => {
    if (!partner) return
    const timer = setTimeout(() => void search(partner), 0)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- procura uma vez, quando a tela abre com um nome
  }, [partner])

  const submit = (event: FormEvent) => {
    event.preventDefault()
    void search(name.trim())
  }
  const send = (to: string) =>
    void run(async () => {
      await act(() => (counter ? rpc('counter_offer', { p_offer: counter.id, p_give: give, p_want: want, p_sticker: sticker }) : rpc('create_offer', { p_player: to, p_give: give, p_want: want, p_sticker: sticker })))
      onSent(to)
    })

  return (
    <div className="flex flex-col gap-4">
      {counter ? (
        <p className="text-lg">{t(TRADES.counterNote, { name: counter.other })}</p>
      ) : (
        <form onSubmit={submit} className="panel flex flex-wrap items-end gap-3 p-4">
          <TextField label={t(TRADES.who)} value={name} onChange={setName} minLength={3} maxLength={16} autoComplete="off" required className="min-w-52 flex-1" />
          <Button type="submit" disabled={busy}>
            {t(TRADES.search)}
          </Button>
          <p className="w-full text-soft">{t(TRADES.whoNote)}</p>
        </form>
      )}
      <ErrorNote error={error} />
      {other && (
        <>
          <p>
            {t(TRADES.pickLimit)} <span className="text-soft">{t(TRADES.wishNote)}</span>
          </p>
          <div className="grid gap-4 lg:grid-cols-2">
            <PickList title={`${t(TRADES.give)}: ${t(TRADES.myItems).toLowerCase()}`} items={mine} wishes={other.wishes} wishLabel={t(TRADES.theyWant)} picked={give} onChange={setGive} />
            <PickList title={`${t(TRADES.get)}: ${t(TRADES.theirItems, { name: other.name })}`} items={other.items} wishes={game?.wishes ?? []} wishLabel={t(TRADES.youWant)} picked={want} onChange={setWant} />
          </div>
          <div>
            <p className="font-semibold">{t(TRADES.sticker)}</p>
            <StickerPicker value={sticker} onPick={setSticker} />
          </div>
          <Button tone="energy" disabled={busy || give.length === 0 || want.length === 0} onClick={() => send(other.name)} className="self-start">
            {t(counter ? TRADES.sendCounter : TRADES.send)}
          </Button>
        </>
      )}
    </div>
  )
}
