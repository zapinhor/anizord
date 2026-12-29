import type { GameText } from './text'

export type CosmeticKind = 'capa' | 'moldura' | 'nome'

export interface Cosmetic {
  readonly id: string
  readonly kind: CosmeticKind
  readonly label: GameText
  readonly price: number
  /** Classe de CSS em src/app/looks.css. */
  readonly look: string
}

/** Enfeites do perfil. Não mudam nada na luta nem na renda. */
export const COSMETICS: readonly Cosmetic[] = [
  { id: 'capa-oficina', kind: 'capa', label: { pt: 'Chão de oficina', en: 'Workshop floor' }, price: 800, look: 'cover-workshop' },
  { id: 'capa-galaxia', kind: 'capa', label: { pt: 'Poeira de estrela', en: 'Stardust' }, price: 2500, look: 'cover-stardust' },
  { id: 'capa-velocidade', kind: 'capa', label: { pt: 'Linhas de impacto', en: 'Impact lines' }, price: 2500, look: 'cover-impact' },
  { id: 'capa-lava', kind: 'capa', label: { pt: 'Lava acordada', en: 'Living lava' }, price: 6000, look: 'cover-lava' },
  { id: 'moldura-perigo', kind: 'moldura', label: { pt: 'Faixa de perigo', en: 'Hazard tape' }, price: 1000, look: 'frame-hazard' },
  { id: 'moldura-neon', kind: 'moldura', label: { pt: 'Néon de fliperama', en: 'Arcade neon' }, price: 3000, look: 'frame-neon' },
  { id: 'moldura-ouro', kind: 'moldura', label: { pt: 'Ouro parafusado', en: 'Bolted gold' }, price: 8000, look: 'frame-gold' },
  { id: 'nome-menta', kind: 'nome', label: { pt: 'Menta elétrica', en: 'Electric mint' }, price: 1200, look: 'name-mint' },
  { id: 'nome-brasa', kind: 'nome', label: { pt: 'Brasa', en: 'Ember' }, price: 3500, look: 'name-ember' },
  { id: 'nome-holo', kind: 'nome', label: { pt: 'Holograma', en: 'Hologram' }, price: 9000, look: 'name-holo' },
]
export const COSMETIC_BY_ID: ReadonlyMap<string, Cosmetic> = new Map(COSMETICS.map((cosmetic) => [cosmetic.id, cosmetic]))

export type Look = Readonly<Partial<Record<CosmeticKind, string>>>

export const lookClass = (look: Look, kind: CosmeticKind): string => COSMETIC_BY_ID.get(look[kind] ?? '')?.look ?? ''
