import type { ClassId } from './classes'
import type { GameText } from './text'

export interface AttackMove {
  readonly label: GameText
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
  ataque: { label: { pt: 'Marretada', en: 'Hammer smash' }, damage: 33, range: 1.7, cooldown: 1.6, windup: 0.35 },
  velocidade: { label: { pt: 'Tesourada', en: 'Scissor snip' }, damage: 9, hits: 2, range: 1.8, cooldown: 0.8, windup: 0.15 },
  laser: { label: { pt: 'Feixe de projetor', en: 'Projector beam' }, damage: 30, range: 7, cooldown: 1.7, windup: 0.4 },
  magia: { label: { pt: 'Bola de sino', en: 'Bell ball' }, damage: 28, range: 4.4, cooldown: 1.8, windup: 0.4, area: true },
  maldicao: {
    label: { pt: 'Ganchada', en: 'Hook swing' },
    damage: 9,
    range: 2.4,
    cooldown: 1.5,
    windup: 0.3,
    curse: { damage: 17, seconds: 3 },
  },
  cura: { label: { pt: 'Seringada', en: 'Syringe jab' }, damage: 20, range: 2.2, cooldown: 1.5, windup: 0.3, drain: 0.35 },
  resistencia: {
    label: { pt: 'Soco de cofre', en: 'Safe punch' },
    damage: 24,
    range: 1.7,
    cooldown: 1.6,
    windup: 0.4,
    weaken: { amount: 0.18, seconds: 2 },
  },
  caos: { label: { pt: 'Luva de mola', en: 'Spring glove' }, damage: 28, range: 3, cooldown: 1.6, windup: 0.3, chaos: true },
}

export interface ShieldMove {
  readonly label: GameText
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
    move: { label: { pt: 'Talhadeira', en: 'Chisel' }, damage: 20, range: 1.7, cooldown: 2, windup: 0.25 },
  },
  velocidade: {
    kind: 'arma',
    move: { label: { pt: 'Espetada', en: 'Skewer poke' }, damage: 13, range: 1.9, cooldown: 1.3, windup: 0.12 },
  },
  laser: {
    kind: 'escudo',
    shield: { label: { pt: 'Antena defletora', en: 'Deflector dish' }, chance: 0.32, block: 0.55, reflect: 0.5 },
  },
  magia: { kind: 'escudo', shield: { label: { pt: 'Argola', en: 'Hoop' }, chance: 0.42, block: 0.58 } },
  maldicao: {
    kind: 'arma',
    move: {
      label: { pt: 'Lamparina', en: 'Oil lamp' },
      damage: 3,
      range: 3,
      cooldown: 2.2,
      windup: 0.25,
      curse: { damage: 18, seconds: 3 },
    },
  },
  cura: {
    kind: 'escudo',
    shield: { label: { pt: 'Tampa de panela', en: 'Pot lid' }, chance: 0.36, block: 0.5, recycle: 0.4 },
  },
  resistencia: { kind: 'escudo', shield: { label: { pt: 'Porta de cofre', en: 'Safe door' }, chance: 0.46, block: 0.58 } },
  caos: {
    kind: 'arma',
    move: { label: { pt: 'Frigideira', en: 'Frying pan' }, damage: 16, range: 2, cooldown: 2, windup: 0.25, chaos: true },
  },
}

export type SpecialMove =
  | { readonly kind: 'ataque'; readonly move: Omit<AttackMove, 'cooldown'> }
  | { readonly kind: 'cura'; readonly label: GameText; readonly amount: number }
  | { readonly kind: 'guarda'; readonly label: GameText; readonly amount: number; readonly seconds: number }
  | { readonly kind: 'turbo'; readonly label: GameText; readonly amount: number; readonly seconds: number }
  | { readonly kind: 'caos'; readonly label: GameText }

/** Cabeça: especial com recarga própria. */
export const SPECIAL: Readonly<Record<ClassId, SpecialMove>> = {
  ataque: { kind: 'ataque', move: { label: { pt: 'Cabeçada', en: 'Headbutt' }, damage: 50, range: 2, windup: 0.4 } },
  velocidade: { kind: 'turbo', label: { pt: 'Ventoinha no máximo', en: 'Fan on full blast' }, amount: 0.7, seconds: 3.2 },
  laser: { kind: 'ataque', move: { label: { pt: 'Farol alto', en: 'High beams' }, damage: 38, range: 8, windup: 0.5 } },
  magia: {
    kind: 'ataque',
    move: { label: { pt: 'Badalada', en: 'Bell toll' }, damage: 32, range: 5, windup: 0.5, area: true },
  },
  maldicao: {
    kind: 'ataque',
    move: {
      label: { pt: 'Mau contato', en: 'Loose wire' },
      damage: 4,
      range: 4,
      windup: 0.4,
      curse: { damage: 38, seconds: 4 },
    },
  },
  cura: { kind: 'cura', label: { pt: 'Chá de óleo', en: 'Oil tea' }, amount: 0.065 },
  resistencia: { kind: 'guarda', label: { pt: 'Trancado por dentro', en: 'Locked from the inside' }, amount: 0.5, seconds: 3.6 },
  caos: { kind: 'caos', label: { pt: 'Botão errado', en: 'Wrong button' } },
}

export interface ChaosOutcome {
  readonly label: GameText
  readonly factor: number
  readonly stunTarget?: number
  readonly stunSelf?: number
  readonly curse?: { readonly damage: number; readonly seconds: number }
}

export const CHAOS_OUTCOMES: readonly ChaosOutcome[] = [
  { label: { pt: 'Escorregou na própria mola', en: 'Slipped on its own spring' }, factor: 0, stunSelf: 0.4 },
  { label: { pt: 'Pegou de raspão', en: 'Just a graze' }, factor: 0.6 },
  { label: { pt: 'Foi sem querer', en: 'Total accident' }, factor: 1 },
  { label: { pt: 'Pegou em cheio', en: 'Direct hit' }, factor: 1.8 },
  { label: { pt: 'Deu nó no parafuso', en: 'Tied a screw in a knot' }, factor: 1, stunTarget: 0.6 },
  { label: { pt: 'Soltou fumaça', en: 'Let out smoke' }, factor: 0.8, curse: { damage: 18, seconds: 3 } },
]

export type ChaosPerkId = 'dano' | 'turbo' | 'casco' | 'esquiva'

/** Bônus sorteado pelo tronco de Caos no começo da luta. */
export const CHAOS_PERKS: readonly { readonly id: ChaosPerkId; readonly label: GameText; readonly amount: number }[] = [
  { id: 'dano', label: { pt: 'Acordou com raiva', en: 'Woke up angry' }, amount: 0.12 },
  { id: 'turbo', label: { pt: 'Tomou café demais', en: 'Had too much coffee' }, amount: 0.12 },
  { id: 'casco', label: { pt: 'Achou uma lataria extra', en: 'Found spare plating' }, amount: 0.09 },
  { id: 'esquiva', label: { pt: 'Está todo desparafusado', en: 'Has a few loose screws' }, amount: 0.08 },
]

export interface FusionPart {
  readonly noun: GameText
  readonly adjective: GameText
  readonly damage: number
  readonly curse?: number
  readonly heal?: number
  readonly guard?: number
  /** Soma um dano sorteado entre 0 e este valor. */
  readonly randomDamage?: number
}

/** O que cada piloto soma ao Golpe Fusão, conforme a classe. */
export const FUSION_PARTS: Readonly<Record<ClassId, FusionPart>> = {
  ataque: { noun: { pt: 'Marretada', en: 'Hammer' }, adjective: { pt: 'Bruta', en: 'Brutal' }, damage: 16 },
  velocidade: { noun: { pt: 'Voadora', en: 'Flying Kick' }, adjective: { pt: 'Turbinada', en: 'Turbo' }, damage: 15 },
  laser: { noun: { pt: 'Rajada', en: 'Blast' }, adjective: { pt: 'Ofuscante', en: 'Blinding' }, damage: 15 },
  magia: { noun: { pt: 'Explosão', en: 'Explosion' }, adjective: { pt: 'Enfeitiçada', en: 'Spellbound' }, damage: 15 },
  maldicao: { noun: { pt: 'Praga', en: 'Plague' }, adjective: { pt: 'Amaldiçoada', en: 'Cursed' }, damage: 3, curse: 15 },
  cura: { noun: { pt: 'Vacina', en: 'Vaccine' }, adjective: { pt: 'Medicinal', en: 'Medicinal' }, damage: 6, heal: 0.02 },
  resistencia: { noun: { pt: 'Trombada', en: 'Tackle' }, adjective: { pt: 'Blindada', en: 'Armored' }, damage: 7, guard: 0.09 },
  caos: { noun: { pt: 'Gambiarra', en: 'Jury-Rig' }, adjective: { pt: 'Imprevisível', en: 'Unpredictable' }, damage: 0, randomDamage: 30 },
}

export const FUSION_CURSE_SECONDS = 3
export const FUSION_GUARD_SECONDS = 3
