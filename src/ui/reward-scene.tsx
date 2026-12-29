'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { PACKS } from '@/i18n/packs'
import { UI } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { useReducedMotion } from '@/state/preferences'
import { Button } from './button'
import { gapOf, useReward } from './use-reward'

const COUNT_MS = 950

/** Número que sobe de zero até o valor. Leitor de tela ouve só o valor. */
export function CountUp({ value }: { value: number }) {
  const { lang } = useLang()
  const calm = useReducedMotion()
  const [shown, setShown] = useState(calm ? value : 0)
  useEffect(() => {
    if (calm) return
    const began = performance.now()
    let frame = 0
    const step = (now: number) => {
      const share = Math.min(1, Math.max(0, now - began) / COUNT_MS)
      setShown(Math.round(value * (1 - (1 - share) ** 3)))
      if (share < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [calm, value])
  const format = (amount: number) => amount.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en')
  return (
    <>
      <span aria-hidden="true" className="tabular-nums">
        {format(shown)}
      </span>
      <span className="sr-only">{format(value)}</span>
    </>
  )
}

interface RewardSceneProps {
  readonly title: string
  readonly note?: string
  readonly color: string
  /** O que voa para a esfera, na ordem: ciclos ou cartas. */
  readonly fuel: readonly ReactNode[]
  /** Largura de cada um e distância entre dois vizinhos, em CSS. */
  readonly size: { readonly width: string; readonly step: string }
  readonly onClose: () => void
  /** Botões do fim, antes do de fechar. */
  readonly actions?: ReactNode
  /** A recompensa. Só entra na tela quando a esfera estoura. */
  readonly children: ReactNode
}

/** Recompensa em tela cheia: o que rendeu entra numa esfera de luz, ela cresce, estoura e entrega o prêmio. */
export function RewardScene({ title, note, color, fuel, size, onClose, actions, children }: RewardSceneProps) {
  const { t } = useLang()
  const dialog = useRef<HTMLDialogElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const orb = useRef<HTMLDivElement>(null)
  const { phase, arrived, skip, front, back } = useReward(fuel.length, color, stage, orb)
  const over = phase === 'fim'

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  const share = arrived / Math.max(1, fuel.length)
  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        if (over) onClose()
        else skip()
      }}
      onClose={() => {
        // No segundo Esc seguido o navegador fecha sem passar pelo onCancel.
        if (!dialog.current?.open) onClose()
      }}
      className="scene-dialog m-0 h-dvh max-h-none w-dvw max-w-none overflow-hidden bg-transparent p-0 text-white backdrop:bg-night/92 backdrop:backdrop-blur-sm"
    >
      <div ref={stage} className="absolute inset-0 flex flex-col">
        <div aria-hidden="true" className="scene-dots absolute inset-0 opacity-35" style={{ color }} />
        <canvas ref={back} aria-hidden="true" className="absolute inset-0 size-full" />
        <div className={`relative px-3 pt-6 text-center transition-opacity duration-300 sm:pt-10 short:pt-2 ${phase === 'juntar' ? 'opacity-0' : ''}`}>
          <h2 className="font-display text-4xl leading-tight sm:text-6xl short:text-2xl">{title}</h2>
          {note && <p className="mx-auto mt-1 w-fit max-w-xl rounded-lg bg-ink px-3 text-lg leading-snug">{note}</p>}
        </div>
        <div className="relative flex min-h-0 flex-1 items-center justify-center px-3">
          {phase === 'juntar' ? (
            <div aria-hidden="true" className="relative mt-[22vh] size-44 short:mt-[12vh] short:size-28">
              <span className="reward-rays absolute -inset-3/4 transition-opacity duration-300" style={{ color, opacity: 0.15 + share * 0.6 }} />
              <div ref={orb} className="absolute inset-0 rounded-full border-4 border-ink transition-transform duration-300 ease-out" style={{ background: `radial-gradient(circle, #fff 12%, #FFF0D2 34%, ${color} 72%)`, transform: `scale(${0.28 + share * 0.72})` }} />
              {fuel.map((node, index) => (
                <span key={index} className="absolute inset-0 flex items-center justify-center">
                  <span
                    className="reward-fly block shrink-0"
                    style={{ width: size.width, '--x': `calc(${index - (fuel.length - 1) / 2} * ${size.step})`, '--y': '-36vh', '--turn': `${index % 2 ? 160 : -160}deg`, '--late': `${index * gapOf(fuel.length)}ms` } as CSSProperties}
                  >
                    {node}
                  </span>
                </span>
              ))}
            </div>
          ) : (
            children
          )}
        </div>
        <div className="relative flex min-h-32 flex-wrap content-start items-start justify-center gap-3 px-3 pt-3 pb-6 short:min-h-0 short:pt-1 short:pb-3">
          {over ? (
            <>
              {actions}
              <Button tone="cream" autoFocus onClick={onClose}>
                {t(UI.proceed)}
              </Button>
            </>
          ) : (
            <Button tone="plain" onClick={skip}>
              {t(PACKS.skip)}
            </Button>
          )}
        </div>
        <canvas ref={front} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />
        {phase === 'romper' && <div aria-hidden="true" className="scene-flash pointer-events-none absolute inset-0 bg-cream" />}
      </div>
    </dialog>
  )
}
