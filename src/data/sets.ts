import type { ClassId } from './classes'
import { SLOT_IDS, type SlotId } from './slots'
import type { GameText } from './text'

export const SET_IDS = [
  'guardiao',
  'perfurador',
  'relampago',
  'farol',
  'campanario',
  'espectro',
  'socorro',
  'curinga',
] as const

export type SetId = (typeof SET_IDS)[number]

export type StatId = 'hp' | 'damage' | 'haste' | 'accuracy' | 'dodge'

export const STAT_IDS: readonly StatId[] = ['hp', 'damage', 'haste', 'accuracy', 'dodge']

export const STAT_LABELS: Readonly<Record<StatId, GameText>> = {
  hp: { pt: 'Casco', en: 'Hull' },
  damage: { pt: 'Força', en: 'Power' },
  haste: { pt: 'Ritmo', en: 'Tempo' },
  accuracy: { pt: 'Mira', en: 'Aim' },
  dodge: { pt: 'Esquiva', en: 'Dodge' },
}

/** Quanto vale um ponto de cada atributo. */
export const STAT_VALUE: Readonly<Record<StatId, number>> = {
  hp: 0.006,
  damage: 0.006,
  haste: 0.006,
  accuracy: 0.004,
  dodge: 0.003,
}

export type SetBonus = Partial<
  Record<'damage' | 'haste' | 'accuracy' | 'dodge' | 'reduction' | 'fusionRate' | 'regen' | 'thorns' | 'hp', number>
>

export interface SetInfo {
  readonly label: GameText
  /** Pilotos deste tipo de poder rendem mais nas peças do set. */
  readonly power: ClassId
  /** Pontos de atributo de cada peça no nível 1. Todo set soma 3. */
  readonly stats: Partial<Record<StatId, number>>
  /** Bônus do set completo. Com 3 peças vale a metade. */
  readonly bonus: SetBonus
  readonly bonusText: GameText
  readonly lore: GameText
}

export const SETS: Readonly<Record<SetId, SetInfo>> = {
  guardiao: {
    label: { pt: 'Guardião', en: 'Guardian' },
    power: 'resistencia',
    stats: { hp: 3 },
    bonus: { reduction: 0.04 },
    bonusText: { pt: 'recebe 4% menos dano', en: 'takes 4% less damage' },
    lore: { pt: 'Foi porta de banco. Ainda não abre para estranhos.', en: 'It used to be a bank door. It still does not open for strangers.' },
  },
  perfurador: {
    label: { pt: 'Perfurador', en: 'Driller' },
    power: 'ataque',
    stats: { damage: 3 },
    bonus: { damage: 0.05 },
    bonusText: { pt: 'causa 5% mais dano', en: 'deals 5% more damage' },
    lore: { pt: 'Feito para obra. A vizinhança pediu a demissão dele.', en: 'Built for roadworks. The neighbours asked for it to be fired.' },
  },
  relampago: {
    label: { pt: 'Relâmpago', en: 'Lightning' },
    power: 'velocidade',
    stats: { dodge: 2, haste: 1 },
    bonus: { haste: 0.06, dodge: 0.03 },
    bonusText: { pt: '6% mais ritmo e 3% mais esquiva', en: '6% more tempo and 3% more dodge' },
    lore: { pt: 'Chega antes do próprio barulho e esquece por que veio.', en: 'Arrives before its own noise and forgets why it came.' },
  },
  farol: {
    label: { pt: 'Farol', en: 'Lighthouse' },
    power: 'laser',
    stats: { damage: 2, accuracy: 1 },
    bonus: { accuracy: 0.04, damage: 0.05 },
    bonusText: { pt: '4% mais mira e 5% mais dano', en: '4% more aim and 5% more damage' },
    lore: { pt: 'Enxerga a três cidades de distância. Tropeça no que está perto.', en: 'Sees three towns away. Trips on whatever is close.' },
  },
  campanario: {
    label: { pt: 'Campanário', en: 'Belfry' },
    power: 'magia',
    stats: { haste: 2, damage: 1 },
    bonus: { fusionRate: 0.2 },
    bonusText: { pt: 'a barra de fusão enche 25% mais rápido', en: 'the fusion bar fills 25% faster' },
    lore: { pt: 'Toca sozinho à meia-noite. E às três. E às quatro.', en: 'Rings by itself at midnight. And at three. And at four.' },
  },
  espectro: {
    label: { pt: 'Espectro', en: 'Specter' },
    power: 'maldicao',
    stats: { damage: 2, dodge: 1 },
    bonus: { thorns: 2 },
    bonusText: { pt: 'amaldiçoa quem bate de perto', en: 'curses whoever hits it up close' },
    lore: { pt: 'Achado num ferro-velho que já tinha fechado há anos.', en: 'Found in a scrapyard that had been closed for years.' },
  },
  socorro: {
    label: { pt: 'Socorro', en: 'Rescue' },
    power: 'cura',
    stats: { hp: 2, haste: 1 },
    bonus: { regen: 0.0015 },
    bonusText: { pt: 'recupera cerca de 2% do casco por minuto', en: 'recovers about 2% of the hull per minute' },
    lore: { pt: 'Atende qualquer emergência, inclusive as que ele causou.', en: 'Answers any emergency, including the ones it caused.' },
  },
  curinga: {
    label: { pt: 'Curinga', en: 'Wildcard' },
    power: 'caos',
    stats: { hp: 1, damage: 1, dodge: 1 },
    bonus: { hp: 0.025, damage: 0.025, haste: 0.025 },
    bonusText: { pt: '2,5% mais casco, dano e ritmo', en: '2.5% more hull, damage and tempo' },
    lore: { pt: 'Nenhuma peça veio com manual. Metade veio com confete.', en: 'No part came with a manual. Half came with confetti.' },
  },
}

export const SET_TIERS = [
  { parts: 5, share: 1 },
  { parts: 3, share: 0.5 },
] as const

export function isSetId(value: unknown): value is SetId {
  return SET_IDS.some((id) => id === value)
}

/** Código da peça no banco e nos links: "guardiao:cabeca". */
export type PartRef = `${SetId}:${SlotId}`

export const PART_REFS: readonly PartRef[] = SET_IDS.flatMap((set) => SLOT_IDS.map((slot) => `${set}:${slot}` as const))

export function parsePartRef(ref: string): { setId: SetId; slot: SlotId } | null {
  const [set, slot] = ref.split(':')
  const slotId = SLOT_IDS.find((id) => id === slot)
  return isSetId(set) && slotId ? { setId: set, slot: slotId } : null
}
