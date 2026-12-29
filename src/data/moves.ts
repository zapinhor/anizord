import type { ClassId } from './classes'

export interface AttackMove {
  readonly label: string
  readonly damage: number
  /** Quantos acertos separados o golpe tem. */
  readonly hits?: number
  readonly range: number
  readonly cooldown: number
  readonly windup: number
  /** Dano em área: a esquiva só reduz, não anula. */
  readonly area?: boolean
  /** Dano contínuo: total distribuído pela duração. */
  readonly curse?: { readonly damage: number; readonly seconds: number }
  /** Fração do dano que volta como vida. */
  readonly drain?: number
  /** Reduz o dano do alvo por um tempo. */
  readonly weaken?: { readonly amount: number; readonly seconds: number }
  /** Sorteia um resultado em CHAOS_OUTCOMES a cada uso. */
  readonly chaos?: boolean
}

/** Braço direito: arma principal. */
export const RIGHT_ARM: Readonly<Record<ClassId, AttackMove>> = {
  ataque: { label: 'Marretada', damage: 33, range: 1.7, cooldown: 1.6, windup: 0.35 },
  velocidade: { label: 'Tesourada', damage: 9, hits: 2, range: 1.8, cooldown: 0.8, windup: 0.15 },
  laser: { label: 'Feixe de projetor', damage: 30, range: 7, cooldown: 1.7, windup: 0.4 },
  magia: { label: 'Bola de sino', damage: 28, range: 4.4, cooldown: 1.8, windup: 0.4, area: true },
  maldicao: {
    label: 'Ganchada',
    damage: 9,
    range: 2.4,
    cooldown: 1.5,
    windup: 0.3,
    curse: { damage: 17, seconds: 3 },
  },
  cura: { label: 'Seringada', damage: 20, range: 2.2, cooldown: 1.5, windup: 0.3, drain: 0.35 },
  resistencia: {
    label: 'Soco de cofre',
    damage: 24,
    range: 1.7,
    cooldown: 1.6,
    windup: 0.4,
    weaken: { amount: 0.18, seconds: 2 },
  },
  caos: { label: 'Luva de mola', damage: 28, range: 3, cooldown: 1.6, windup: 0.3, chaos: true },
}

export interface ShieldMove {
  readonly label: string
  readonly chance: number
  /** Fração do dano barrada quando o escudo entra. */
  readonly block: number
  /** Fração do dano barrado que volta no atacante. */
  readonly reflect?: number
  /** Fração do dano barrado que vira vida. */
  readonly recycle?: number
}

export type LeftArm =
  | { readonly kind: 'arma'; readonly move: AttackMove }
  | { readonly kind: 'escudo'; readonly shield: ShieldMove }

/** Braço esquerdo: escudo ou segunda arma, conforme a classe. */
export const LEFT_ARM: Readonly<Record<ClassId, LeftArm>> = {
  ataque: {
    kind: 'arma',
    move: { label: 'Talhadeira', damage: 20, range: 1.7, cooldown: 2, windup: 0.25 },
  },
  velocidade: {
    kind: 'arma',
    move: { label: 'Espetada', damage: 13, range: 1.9, cooldown: 1.3, windup: 0.12 },
  },
  laser: {
    kind: 'escudo',
    shield: { label: 'Antena defletora', chance: 0.32, block: 0.55, reflect: 0.5 },
  },
  magia: { kind: 'escudo', shield: { label: 'Argola', chance: 0.42, block: 0.58 } },
  maldicao: {
    kind: 'arma',
    move: {
      label: 'Lamparina',
      damage: 3,
      range: 3,
      cooldown: 2.2,
      windup: 0.25,
      curse: { damage: 18, seconds: 3 },
    },
  },
  cura: {
    kind: 'escudo',
    shield: { label: 'Tampa de panela', chance: 0.36, block: 0.5, recycle: 0.4 },
  },
  resistencia: { kind: 'escudo', shield: { label: 'Porta de cofre', chance: 0.46, block: 0.58 } },
  caos: {
    kind: 'arma',
    move: { label: 'Frigideira', damage: 16, range: 2, cooldown: 2, windup: 0.25, chaos: true },
  },
}

export type SpecialMove =
  | { readonly kind: 'ataque'; readonly move: Omit<AttackMove, 'cooldown'> }
  | { readonly kind: 'cura'; readonly label: string; readonly amount: number }
  | { readonly kind: 'guarda'; readonly label: string; readonly amount: number; readonly seconds: number }
  | { readonly kind: 'turbo'; readonly label: string; readonly amount: number; readonly seconds: number }
  | { readonly kind: 'caos'; readonly label: string }

/** Cabeça: especial com recarga própria. */
export const SPECIAL: Readonly<Record<ClassId, SpecialMove>> = {
  ataque: { kind: 'ataque', move: { label: 'Cabeçada', damage: 50, range: 2, windup: 0.4 } },
  velocidade: { kind: 'turbo', label: 'Ventoinha no máximo', amount: 0.7, seconds: 3.2 },
  laser: { kind: 'ataque', move: { label: 'Farol alto', damage: 38, range: 8, windup: 0.5 } },
  magia: {
    kind: 'ataque',
    move: { label: 'Badalada', damage: 32, range: 5, windup: 0.5, area: true },
  },
  maldicao: {
    kind: 'ataque',
    move: {
      label: 'Mau contato',
      damage: 4,
      range: 4,
      windup: 0.4,
      curse: { damage: 38, seconds: 4 },
    },
  },
  cura: { kind: 'cura', label: 'Chá de óleo', amount: 0.065 },
  resistencia: { kind: 'guarda', label: 'Trancado por dentro', amount: 0.5, seconds: 3.6 },
  caos: { kind: 'caos', label: 'Botão errado' },
}

export interface ChaosOutcome {
  readonly label: string
  readonly factor: number
  readonly stunTarget?: number
  readonly stunSelf?: number
  readonly curse?: { readonly damage: number; readonly seconds: number }
}

export const CHAOS_OUTCOMES: readonly ChaosOutcome[] = [
  { label: 'Escorregou na própria mola', factor: 0, stunSelf: 0.4 },
  { label: 'Pegou de raspão', factor: 0.6 },
  { label: 'Foi sem querer', factor: 1 },
  { label: 'Pegou em cheio', factor: 1.8 },
  { label: 'Deu nó no parafuso', factor: 1, stunTarget: 0.6 },
  { label: 'Soltou fumaça', factor: 0.8, curse: { damage: 18, seconds: 3 } },
]

export type ChaosPerkId = 'dano' | 'turbo' | 'casco' | 'esquiva'

/** Bônus sorteado pelo tronco de Caos no começo da luta. */
export const CHAOS_PERKS: readonly { readonly id: ChaosPerkId; readonly label: string; readonly amount: number }[] = [
  { id: 'dano', label: 'Acordou com raiva', amount: 0.12 },
  { id: 'turbo', label: 'Tomou café demais', amount: 0.12 },
  { id: 'casco', label: 'Achou uma lataria extra', amount: 0.09 },
  { id: 'esquiva', label: 'Está todo desparafusado', amount: 0.08 },
]

export interface FusionPart {
  readonly noun: string
  readonly adjective: string
  readonly damage: number
  readonly curse?: number
  readonly heal?: number
  readonly guard?: number
  /** Soma um dano sorteado entre 0 e este valor. */
  readonly randomDamage?: number
}

/** O que cada piloto soma ao Golpe Fusão, conforme a classe. */
export const FUSION_PARTS: Readonly<Record<ClassId, FusionPart>> = {
  ataque: { noun: 'Marretada', adjective: 'Bruta', damage: 16 },
  velocidade: { noun: 'Voadora', adjective: 'Turbinada', damage: 15 },
  laser: { noun: 'Rajada', adjective: 'Ofuscante', damage: 15 },
  magia: { noun: 'Explosão', adjective: 'Enfeitiçada', damage: 15 },
  maldicao: { noun: 'Praga', adjective: 'Amaldiçoada', damage: 3, curse: 15 },
  cura: { noun: 'Vacina', adjective: 'Medicinal', damage: 6, heal: 0.02 },
  resistencia: { noun: 'Trombada', adjective: 'Blindada', damage: 7, guard: 0.09 },
  caos: { noun: 'Gambiarra', adjective: 'Imprevisível', damage: 0, randomDamage: 30 },
}

export const FUSION_CURSE_SECONDS = 3
export const FUSION_GUARD_SECONDS = 3
