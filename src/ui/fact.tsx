import type { ReactNode } from 'react'

/** Uma linha de ficha: o que é e quanto vale. */
export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b-2 border-night py-2">
      <dt className="text-soft">{label}</dt>
      <dd className="font-bold">{children}</dd>
    </div>
  )
}

export const percentOf = (value: number) => Math.round(value * 1000) / 10
