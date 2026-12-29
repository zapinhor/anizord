'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { RULES } from '@/data/economy'
import { TRADES } from '@/i18n/market'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { Item, OtherPlayer } from '@/net/types'
import { isFree, stacksOf } from '@/state/items'
import { act } from '@/state/session'
import { ErrorNote, Panel } from './bits'
import { Button } from './button'
import { ItemCard } from './item-card'
import { TextField } from './text-field'
import { useAction } from './use-action'

function PickList({ title, items, picked, onChange }: { title: string; items: readonly Item[]; picked: readonly string[]; onChange: (ids: readonly string[]) => void }) {
  const { t } = useLang()
  return (
    <Panel title={`${title} (${picked.length}/${RULES.maxItemsPerSide})`} className="flex flex-col gap-3">
      {items.length === 0 ? (
        <p className="text-soft">{t(TRADES.nothing)}</p>
      ) : (
        <ul className="grid max-h-[32rem] grid-cols-2 gap-3 overflow-y-auto p-1 sm:grid-cols-3">
          {stacksOf(items).flatMap((stack) =>
            stack.items.map((item) => {
              const selected = picked.includes(item.id)
              return (
                <li key={item.id}>
                  <ItemCard
                    item={item}
                    selected={selected}
                    disabled={!selected && picked.length >= RULES.maxItemsPerSide}
                    onClick={() => onChange(selected ? picked.filter((id) => id !== item.id) : [...picked, item.id])}
                  />
                </li>
              )
            }),
          )}
        </ul>
      )}
    </Panel>
  )
}

/** Monta uma proposta: procura o outro piloto e escolhe itens dos dois lados. */
export function TradeForm({ items, partner, onSent }: { items: readonly Item[]; partner: string; onSent: (name: string) => void }) {
  const { t } = useLang()
  const { run, busy, error } = useAction()
  const [name, setName] = useState(partner)
  const [other, setOther] = useState<OtherPlayer | null>(null)
  const [give, setGive] = useState<readonly string[]>([])
  const [want, setWant] = useState<readonly string[]>([])

  const search = (who: string) =>
    run(async () => {
      setOther(null)
      setWant([])
      setOther(await rpc('view_player', { p_name: who }))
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
      await act(() => rpc('create_offer', { p_player: to, p_give: give, p_want: want }))
      onSent(to)
    })

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={submit} className="panel flex flex-wrap items-end gap-3 p-4">
        <TextField label={t(TRADES.who)} value={name} onChange={setName} minLength={3} maxLength={16} autoComplete="off" required className="min-w-52 flex-1" />
        <Button type="submit" disabled={busy}>
          {t(TRADES.search)}
        </Button>
        <p className="w-full text-soft">{t(TRADES.whoNote)}</p>
      </form>
      <ErrorNote error={error} />
      {other && (
        <>
          <p>{t(TRADES.pickLimit)}</p>
          <div className="grid gap-4 lg:grid-cols-2">
            <PickList title={`${t(TRADES.give)}: ${t(TRADES.myItems).toLowerCase()}`} items={items.filter((item) => isFree(item) && !item.bound)} picked={give} onChange={setGive} />
            <PickList title={`${t(TRADES.get)}: ${t(TRADES.theirItems, { name: other.name })}`} items={other.items} picked={want} onChange={setWant} />
          </div>
          <Button tone="energy" disabled={busy || give.length === 0 || want.length === 0} onClick={() => send(other.name)} className="self-start">
            {t(TRADES.send)}
          </Button>
        </>
      )}
    </div>
  )
}
