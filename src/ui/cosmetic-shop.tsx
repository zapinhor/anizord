'use client'

import { play } from '@/audio/engine'
import { purchase } from '@/audio/sounds'
import { COSMETICS, type Cosmetic, type CosmeticKind } from '@/data/cosmetics'
import { AUCTIONS } from '@/i18n/market'
import { PROFILE } from '@/i18n/social'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { Profile } from '@/net/types'
import { act } from '@/state/session'
import { Coins, ErrorNote } from './bits'
import { Button } from './button'
import { ConfirmButton } from './confirm-button'
import { useAction } from './use-action'

const KINDS: readonly CosmeticKind[] = ['capa', 'moldura', 'nome']

function Preview({ cosmetic: { kind, look }, name }: { cosmetic: Cosmetic; name: string }) {
  if (kind === 'capa') return <span aria-hidden="true" className={`block h-24 rounded-xl border-3 border-night ${look}`} />
  return (
    <span aria-hidden="true" className="flex h-24 items-center justify-center rounded-xl bg-night p-3">
      {kind === 'moldura' ? <span className={`panel block h-14 w-4/5 ${look}`} /> : <span className={`font-display text-3xl ${look}`}>{name}</span>}
    </span>
  )
}

/** Capas, molduras e estilos de nome. Comprou, já fica em uso. */
export function CosmeticShop({ profile, coins, onChange }: { profile: Profile; coins: number; onChange: () => Promise<void> }) {
  const { t } = useLang()
  const { run, busy, error } = useAction()
  const change = (action: () => Promise<unknown>, paid = false) =>
    void run(async () => {
      await act(action)
      if (paid) play(purchase)
      await onChange()
    })
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-soft">{t(PROFILE.cosmeticNote)}</p>
        <Coins amount={coins} />
      </div>
      <ErrorNote error={error} />
      {KINDS.map((kind) => (
        <section key={kind} className="flex flex-col gap-3">
          <h3 className="font-display text-2xl">{t(PROFILE[kind])}</h3>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {COSMETICS.filter((cosmetic) => cosmetic.kind === kind).map((cosmetic) => {
              const { id, label, price } = cosmetic
              const used = profile.look[kind] === id
              return (
                <li key={id} className={`flex flex-col gap-2 rounded-2xl bg-ink p-3 ${used ? 'outline-3 outline-energy' : ''}`}>
                  <Preview cosmetic={cosmetic} name={profile.name} />
                  <h4 className="text-lg leading-tight font-bold">{t(label)}</h4>
                  {profile.cosmetics.includes(id) ? (
                    <Button tone={used ? 'plain' : 'energy'} disabled={busy} onClick={() => change(() => rpc('set_look', { p_kind: kind, p_id: used ? null : id }))}>
                      {t(used ? PROFILE.remove : PROFILE.use)}
                    </Button>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <Coins amount={price} />
                      {price > coins ? (
                        <Button disabled>{t(AUCTIONS.short)}</Button>
                      ) : (
                        <ConfirmButton tone="gold" label={t(AUCTIONS.buy)} sure={t(PROFILE.buySure, { count: price })} disabled={busy} onConfirm={() => change(() => rpc('buy_cosmetic', { p_id: id }), true)} />
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}
