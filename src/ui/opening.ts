import type { Item } from '@/net/types'

export interface Opening {
  readonly items: readonly Item[]
  /** Itens que a pessoa ainda não tinha em nenhum nível. Ausente quando não dá mais para saber. */
  readonly fresh?: ReadonlySet<string>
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
