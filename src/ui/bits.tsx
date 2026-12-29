'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import type { GameText } from '@/data/text'
import { UI } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { Button } from './button'

export function Panel({ title, children, className = '' }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`panel p-4 ${className}`}>
      {title && <h2 className="font-display text-2xl leading-tight">{title}</h2>}
      {children}
    </section>
  )
}

export function CoinIcon({ className = 'size-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 22 22" aria-hidden="true" className={`shrink-0 ${className}`}>
      <circle cx="11" cy="11" r="9.5" fill="#FFC01C" stroke="#7A4B00" strokeWidth="2" />
      <path d="M11 6l1.6 3.6 3.8.3-2.9 2.5.9 3.7L11 14l-3.4 2.1.9-3.7L5.6 9.9l3.8-.3z" fill="#7A4B00" />
    </svg>
  )
}

export function Coins({ amount, className = '' }: { amount: number; className?: string }) {
  const { t, lang } = useLang()
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full bg-night py-1 pr-3 pl-1.5 font-bold text-gold tabular-nums ${className}`}>
      <CoinIcon />
      <span aria-hidden="true">{amount.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en')}</span>
      <span className="sr-only">{t(UI.coins, { count: amount })}</span>
    </span>
  )
}

/** Bolinha com quantos esperam. O texto é para leitor de tela. */
export function Badge({ count, text, className = '' }: { count: number; text: GameText; className?: string }) {
  const { t } = useLang()
  if (count === 0) return null
  return (
    <span className={`min-w-6 rounded-full border-2 border-night bg-[#FF3B4E] px-1.5 text-center text-sm leading-snug font-bold text-white tabular-nums ${className}`}>
      <span aria-hidden="true">{count > 99 ? '99+' : count}</span>
      <span className="sr-only">{t(text, { count })}</span>
    </span>
  )
}

export function ErrorNote({ error }: { error: GameText | null }) {
  const { t } = useLang()
  return (
    <p role="alert" className={error ? 'rounded-lg border-2 border-alert px-3 py-2 font-semibold text-alert' : 'hidden'}>
      {error && t(error)}
    </p>
  )
}

/** Barra dividida em partes: ciclos, vitórias, nível. */
export function Steps({ done, total, className = 'bg-gold' }: { done: number; total: number; className?: string }) {
  return (
    <div aria-hidden="true" className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
      {Array.from({ length: total }, (_, index) => (
        <span key={index} className={`h-3 rounded ${index < done ? className : 'bg-night'}`} />
      ))}
    </div>
  )
}

interface DialogProps {
  readonly title: string
  /** Gaveta: entra pela direita e ocupa a altura toda. */
  readonly drawer?: boolean
  readonly onClose: () => void
  readonly children: ReactNode
}

/** Janela sobre a página. Fecha no botão, no Esc e no clique fora. */
export function Dialog({ title, drawer = false, onClose, children }: DialogProps) {
  const { t } = useLang()
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className={`border-night bg-panel p-0 text-white backdrop:bg-night/80 ${drawer ? 'dialog-drawer m-0 ml-auto h-dvh max-h-dvh w-[min(22rem,90vw)] border-l-3' : 'dialog-pop m-auto max-h-[92dvh] w-[min(56rem,calc(100vw-1.5rem))] rounded-2xl border-3'}`}
    >
      <div className={`flex flex-col ${drawer ? 'h-full' : 'max-h-[calc(92dvh-6px)]'}`}>
        <div className="flex items-center justify-between gap-3 border-b-3 border-night p-3 pl-4">
          <h2 className="font-display text-2xl leading-tight">{title}</h2>
          <Button tone="plain" onClick={onClose}>
            {t(UI.close)}
          </Button>
        </div>
        <div className="relative overflow-y-auto overscroll-contain p-4">{children}</div>
      </div>
    </dialog>
  )
}
