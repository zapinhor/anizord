import type { Item } from '@/net/types'

export interface Opening {
  readonly items: readonly Item[]
  /** Itens que a pessoa ainda não tinha em nenhum nível. Ausente quando não dá mais para saber. */
  readonly fresh?: ReadonlySet<string>
}

/** A especial é outra carta: conta como nova mesmo para quem tem a comum. */
const keyOf = ({ ref, edition }: Item) => (edition ? `${ref}@${edition}` : ref)

/** Junta o que saiu com a informação de novo ou repetido, olhando a coleção de antes. */
export function openingOf(items: readonly Item[], before: readonly Item[]): Opening {
  const known = new Set(before.map(keyOf))
  const fresh = new Set<string>()
  for (const item of items) {
    if (!known.has(keyOf(item))) fresh.add(item.id)
    known.add(keyOf(item))
  }
  return { items, fresh }
}
