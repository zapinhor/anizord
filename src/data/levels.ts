export const MAX_LEVEL = 5

/** Como o nível aparece na carta. */
export const ROMAN = ['I', 'II', 'III', 'IV', 'V'] as const

/** Multiplica a qualidade do encaixe conforme o nível do piloto. */
export const PILOT_LEVEL = [1, 1.06, 1.13, 1.21, 1.3] as const

/** Multiplica os atributos da peça conforme o nível dela. */
export const PART_LEVEL = [1, 1.5, 2.1, 2.8, 3.6] as const

/** Multiplica o casco conforme o nível da peça do tronco. Acompanha as armas, para a luta não encolher nos níveis altos. */
export const HULL_LEVEL = [1, 1.18, 1.38, 1.62, 1.9] as const

/** Piloto no set do próprio poder, ou na parte do corpo em que é melhor. */
export const MATCH_BONUS = { power: 0.05, slot: 0.05 } as const

export function isLevel(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= MAX_LEVEL
}

export function levelFactor(table: readonly number[], level: number): number {
  const factor = table[level - 1]
  if (factor === undefined) throw new RangeError(`Nível inválido: ${level}`)
  return factor
}
