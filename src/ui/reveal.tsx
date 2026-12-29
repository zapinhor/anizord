'use client'

import type { ReactNode } from 'react'
import { SHOP } from '@/i18n/collection'
import { useLang } from '@/i18n/use-lang'
import type { Item } from '@/net/types'
import { Dialog } from './bits'
import { Button } from './button'
import { ItemFace } from './item-card'

export interface Opening {
  readonly items: readonly Item[]
  /** Itens que a pessoa ainda não tinha em nenhum nível. */
  readonly fresh: ReadonlySet<string>
}

/** Junta o que saiu com a informação de novo ou repetido, olhando a coleção de antes. */
export function openingOf(items: readonly Item[], before: readonly Item[]): Opening {
  const known = new Set(before.map(({ ref }) => ref))
  const fresh = new Set<string>()
  for (const { id, ref } of items) {
    if (!known.has(ref)) fresh.add(id)
    known.add(ref)
  }
  return { items, fresh }
}

/** Mostra os itens ganhos, um depois do outro. */
export function Reveal({ title, opening, onClose, children }: { title: string; opening: Opening; onClose: () => void; children?: ReactNode }) {
  const { t } = useLang()
  return (
    <Dialog title={title} onClose={onClose}>
      <ul className="flex flex-wrap justify-center gap-3">
        {opening.items.map((item, index) => (
          <li key={item.id} className="w-[calc(50%-0.375rem)] max-w-44 animate-pop" style={{ animationDelay: `${index * 0.18}s` }}>
            <ItemFace item={item} note={t(opening.fresh.has(item.id) ? SHOP.fresh : SHOP.repeated)} />
          </li>
        ))}
      </ul>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        {children}
        <Button tone="cream" onClick={onClose}>
          {t(SHOP.keep)}
        </Button>
      </div>
    </Dialog>
  )
}
