import Link from 'next/link'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

export type Tone = 'flame' | 'gold' | 'energy' | 'cream' | 'plain'

const TONES: Readonly<Record<Tone, string>> = {
  flame: 'bg-flame text-ink',
  gold: 'bg-gold text-ink',
  energy: 'bg-energy text-ink',
  cream: 'bg-cream text-ink',
  plain: 'bg-ink text-white',
}
const BASE =
  'inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border-3 border-night px-4 text-center text-lg leading-tight font-bold shadow-block transition-transform hover:-translate-y-0.5 active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly tone?: Tone
}

export function Button({ tone = 'flame', className = '', type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={`${BASE} ${TONES[tone]} ${className}`} {...props} />
}

export function LinkButton({ href, tone = 'flame', className = '', children }: { href: string; tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={`${BASE} ${TONES[tone]} ${className}`}>
      {children}
    </Link>
  )
}
