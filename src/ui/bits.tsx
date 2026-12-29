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

/** Janela sobre a página. Fecha no botão, no Esc e no clique fora. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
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
      className="m-auto max-h-[92dvh] w-[min(56rem,calc(100vw-1.5rem))] rounded-2xl border-3 border-night bg-panel p-0 text-white backdrop:bg-night/80"
    >
      <div className="flex max-h-[calc(92dvh-6px)] flex-col">
        <div className="flex items-center justify-between gap-3 border-b-3 border-night p-3 pl-4">
          <h2 className="font-display text-2xl leading-tight">{title}</h2>
          <Button tone="plain" onClick={onClose}>
            {t(UI.close)}
          </Button>
        </div>
        <div className="overflow-y-auto overscroll-contain p-4">{children}</div>
      </div>
    </dialog>
  )
}
