'use client'

import { useEffect, useRef, useState } from 'react'
import { play } from '@/audio/engine'
import { deflate, jackpot } from '@/audio/rewards'
import { coins as coinSound } from '@/audio/sounds'
import { RULES } from '@/data/economy'
import { WHEEL, WHEEL_TOTAL, type WheelPrize } from '@/data/wheel'
import { SHOP } from '@/i18n/collection'
import { WHEEL_TEXT } from '@/i18n/wheel'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { GameState, Item } from '@/net/types'
import { act, refresh } from '@/state/session'
import { nameOf } from '@/state/items'
import { CoinIcon, ErrorNote } from './bits'
import { Button } from './button'
import { ItemFace } from './item-card'
import { PackArt } from './pack-art'
import { lookOf } from './shop-offers'
import { useAction } from './use-action'
import { useWheel } from './use-wheel'
import { WheelArt } from './wheel-art'

interface Won {
  readonly prize: WheelPrize
  readonly items: readonly Item[]
  readonly round: number
}

/** O que saiu, saltando por cima da roda. */
function Prize({ won: { prize, items } }: { won: Won }) {
  const { t, lang } = useLang()
  const [item] = items
  const { kind } = prize.prize
  return (
    <div className="prize-pop flex max-w-72 flex-col items-center gap-2 rounded-2xl border-3 border-ink bg-night/95 p-4 text-center">
      {item ? (
        <span className="w-32">
          <ItemFace item={item} />
        </span>
      ) : kind === 'pacote' ? (
        <span className="w-28">
          <PackArt look={lookOf(prize.prize.ref)} />
        </span>
      ) : kind === 'moedas' ? (
        <p className="flex items-center gap-2 font-display text-4xl text-gold">
          <CoinIcon className="size-9" /> {t(WHEEL_TEXT.coins, { count: prize.prize.amount.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en') })}
        </p>
      ) : null}
      <p className="text-lg leading-tight font-bold">{kind === 'nada' ? t(WHEEL_TEXT.nothing) : t(WHEEL_TEXT.won, { name: t(item ? nameOf(item) : prize.label) })}</p>
      {item && <p className="text-soft">{t(WHEEL_TEXT.kept)}</p>}
      {kind === 'pacote' && <p className="text-soft">{t(WHEEL_TEXT.stored)}</p>}
    </div>
  )
}

function Odds() {
  const { t, lang } = useLang()
  const percent = (weight: number) => ((weight * 100) / WHEEL_TOTAL).toLocaleString(lang === 'pt' ? 'pt-BR' : 'en', { maximumFractionDigits: 1 })
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-display text-2xl leading-tight">{t(WHEEL_TEXT.odds)}</h3>
      <p className="text-soft">{t(WHEEL_TEXT.oddsNote)}</p>
      <ul className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-1">
        {[...WHEEL]
          .sort((a, b) => b.weight - a.weight)
          .map(({ id, label, color, weight }) => (
            <li key={id} className="flex items-center gap-3 border-b-2 border-night py-1.5 text-lg">
              <span aria-hidden="true" className="size-5 shrink-0 rounded-md border-2 border-ink" style={{ background: color }} />
              <span className="flex-1 leading-tight font-semibold">{t(label)}</span>
              <span className="font-bold tabular-nums">{percent(weight)}%</span>
            </li>
          ))}
      </ul>
    </section>
  )
}

/** Roleta da Loja: o servidor cobra e sorteia; a roda gira até o que já saiu. */
export function WheelPanel({ game, linked }: { game: GameState; linked: boolean }) {
  const { t, lang } = useLang()
  const { run, busy, error } = useAction()
  const { wheel, spinTo, stop } = useWheel()
  const [won, setWon] = useState<Won | null>(null)
  const [turning, setTurning] = useState(false)
  const round = useRef(0)
  const panel = useRef<HTMLElement>(null)
  // Quem veio pelo atalho cai direto na roda, que fica abaixo de "Para abrir".
  useEffect(() => {
    if (linked) panel.current?.scrollIntoView({ block: 'start' })
  }, [linked])
  const short = RULES.wheelPrice - game.player.coins

  const spin = () =>
    void run(async () => {
      setWon(null)
      // O estado novo só entra depois: mostrar as moedas antes contaria o resultado.
      const { prize: id, items } = await act(() => rpc('spin_wheel', {}), false)
      const slice = WHEEL.findIndex((entry) => entry.id === id)
      const prize = WHEEL[slice]
      setTurning(true)
      try {
        if (prize) await spinTo(slice)
      } finally {
        setTurning(false)
        await refresh().catch(() => undefined)
      }
      if (!prize) return
      round.current += 1
      setWon({ prize, items, round: round.current })
      play(prize.prize.kind === 'nada' ? deflate : prize.id === 'devolve' ? coinSound : jackpot)
    })

  return (
    <section ref={panel} aria-label={t(WHEEL_TEXT.title)} className="panel scroll-mt-4 grid gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-10">
      <div className="flex flex-col items-center gap-4">
        <div className="text-center">
          <h2 className="font-display text-3xl leading-tight sm:text-4xl">{t(WHEEL_TEXT.title)}</h2>
          <p className="mx-auto max-w-md text-soft">{t(WHEEL_TEXT.intro)}</p>
        </div>
        <div className="relative w-full max-w-md">
          <WheelArt wheel={wheel} className="w-full" />
          <div role="status" className="absolute inset-0 flex items-center justify-center">
            {won && <Prize key={won.round} won={won} />}
          </div>
        </div>
        <ErrorNote error={error} />
        {turning ? (
          <Button tone="plain" onClick={stop} className="min-w-56">
            {t(WHEEL_TEXT.hurry)}
          </Button>
        ) : (
          <Button tone="gold" disabled={busy || short > 0} onClick={spin} className="min-w-56 text-2xl">
            {short > 0 ? (
              t(SHOP.short, { count: short.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en') })
            ) : busy ? (
              t(WHEEL_TEXT.spinning)
            ) : (
              <>
                {t(WHEEL_TEXT.spin)} <CoinIcon className="size-6" /> {RULES.wheelPrice}
              </>
            )}
          </Button>
        )}
      </div>
      <Odds />
    </section>
  )
}
