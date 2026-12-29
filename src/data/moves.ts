import type { ClassId } from './classes'
import type { GameText } from './text'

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

/** O que o piloto faz com a arma que opera, conforme o poder dele. */
export interface Touch {
  readonly text: GameText
  readonly damage?: number
  readonly rate?: number
  readonly accuracy?: number
  /** Multiplica a barra de fusão que os acertos enchem. */
  readonly charge?: number
  /** Fração do dano que vira dano contínuo. */
  readonly curse?: number
  /** Fração do dano que volta como vida. */
  readonly drain?: number
  /** Dano a menos que o robô recebe. */
  readonly reduction?: number
  /** Cada acerto sorteia um multiplicador entre estes dois. */
  readonly luck?: readonly [number, number]
}

export const TOUCH: Readonly<Record<ClassId, Touch>> = {
  ataque: { text: { pt: '+12% de dano na arma', en: '+12% weapon damage' }, damage: 1.12 },
  velocidade: { text: { pt: 'a arma age 12% mais rápido', en: 'the weapon acts 12% faster' }, rate: 1.12 },
  laser: { text: { pt: 'a arma erra menos e bate 6% mais', en: 'the weapon misses less and hits 6% harder' }, damage: 1.06, accuracy: 0.08 },
  magia: { text: { pt: 'os acertos enchem 60% mais a barra de fusão', en: 'hits fill the fusion bar 60% more' }, damage: 1.05, charge: 1.6 },
  maldicao: { text: { pt: 'cada acerto continua doendo: +14% do dano', en: 'every hit keeps hurting: +14% damage' }, curse: 0.14 },
  cura: { text: { pt: '14% do dano volta como vida', en: '14% of the damage comes back as health' }, drain: 0.14 },
  resistencia: { text: { pt: 'o robô recebe 4% menos dano', en: 'the mecha takes 4% less damage' }, reduction: 0.04 },
  caos: { text: { pt: 'cada acerto vale de 60% a 170%, no sorteio', en: 'every hit is worth 60% to 170%, at random' }, luck: [0.6, 1.7] },
}
