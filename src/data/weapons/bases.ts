import type { WeaponInfo } from './types'

/** Armas da base, junto dos pés. */
export const BASE_WEAPONS = {
  turbina: {
    label: { pt: 'Turbina', en: 'Booster' },
    text: { pt: 'Corre mais, empurra mais e bate de frente.', en: 'Runs faster, pushes harder and rams head-on.' },
    mount: 'base', rarity: 'comum', weight: 2, power: 'velocidade', paint: 'farol',
    motion: 'passiva', damage: 0, every: 1, reach: 0, passive: { push: 0.35, speed: 0.4, ram: 17 },
  },
  rampa: {
    label: { pt: 'Rampa', en: 'Flip ramp' },
    text: { pt: 'Entra por baixo e capota o rival.', en: 'Slides under and flips the rival over.' },
    mount: 'base', rarity: 'comum', weight: 2, power: 'resistencia', paint: 'relampago',
    motion: 'golpe', damage: 8, every: 4.2, reach: 1.4, wind: 0.2, knock: 0.6, topple: 0.7,
  },
  serraDeChao: {
    label: { pt: 'Serras de chão', en: 'Floor saws' },
    text: { pt: 'Comem os pés de quem encosta.', en: 'They eat the feet of whoever touches them.' },
    mount: 'base', rarity: 'comum', weight: 3, power: 'maldicao', paint: 'perfurador',
    motion: 'contato', damage: 3.8, every: 0.32, reach: 1.4, pierce: true,
  },
  plataforma: {
    label: { pt: 'Plataforma giratória', en: 'Spinning platform' },
    text: { pt: 'Gira por baixo e derruba o rival de costas.', en: 'Spins underneath and knocks the rival flat.' },
    mount: 'base', rarity: 'raro', weight: 4, power: 'caos', paint: 'curinga',
    motion: 'giro', damage: 32, every: 2.9, reach: 1.7, topple: 0.8, pierce: true,
  },
  mina: {
    label: { pt: 'Solta-minas', en: 'Mine layer' },
    text: { pt: 'Deixa minas no chão, bem onde o rival vai pisar.', en: 'Drops mines right where the rival is about to step.' },
    mount: 'base', rarity: 'raro', weight: 3, power: 'maldicao', paint: 'espectro',
    motion: 'arco', damage: 34, every: 2.8, reach: 3.2, wind: 0.15, flight: 8, pierce: true, knock: 0.6,
  },
  ancora: {
    label: { pt: 'Âncora', en: 'Anchor' },
    text: { pt: 'Ninguém derruba, ninguém empurra.', en: 'Nobody knocks you over, nobody pushes you.' },
    mount: 'base', rarity: 'raro', weight: 3, power: 'resistencia', paint: 'guardiao',
    motion: 'passiva', damage: 0, every: 1, reach: 0, passive: { steady: true, push: 0.25, reduction: 0.1 },
  },
  mola: {
    label: { pt: 'Molas', en: 'Springs' },
    text: { pt: 'Pula e cai em cima do rival.', en: 'Jumps and lands on top of the rival.' },
    mount: 'base', rarity: 'raro', weight: 3, power: 'caos', paint: 'socorro',
    motion: 'golpe', damage: 32, every: 2.6, reach: 2.4, wind: 0.5, pierce: true,
  },
  gelo: {
    label: { pt: 'Jato de gelo', en: 'Frost jet' },
    text: { pt: 'Congela as engrenagens: tudo no rival fica lento.', en: 'Freezes the gears: everything on the rival slows down.' },
    mount: 'base', rarity: 'epico', weight: 4, power: 'magia', paint: 'socorro',
    motion: 'jato', damage: 4.4, every: 0.4, reach: 2.6, chill: { amount: 0.25, seconds: 0.8 },
  },
  ima: {
    label: { pt: 'Ímã defletor', en: 'Deflector magnet' },
    text: { pt: 'Puxa o rival e desvia metade dos tiros.', en: 'Pulls the rival in and bends half the shots away.' },
    mount: 'base', rarity: 'epico', weight: 4, power: 'cura', paint: 'farol',
    motion: 'pulso', damage: 17, every: 2.6, reach: 6, wind: 0.2, knock: -1.8, passive: { deflect: 0.5, push: 0.3 },
  },
  repulsor: {
    label: { pt: 'Repulsor', en: 'Repulsor' },
    text: { pt: 'Uma onda que joga o rival para longe, de preferência contra a parede.', en: 'A wave that throws the rival away, ideally into the wall.' },
    mount: 'base', rarity: 'raro', weight: 3, power: 'magia', paint: 'campanario',
    motion: 'pulso', damage: 18, every: 3, reach: 2.6, wind: 0.2, knock: 2.6, pierce: true,
  },
  marchaRe: {
    label: { pt: 'Marcha a ré', en: 'Reverse gear' },
    text: { pt: 'Começa a luta fugindo, para as armas de longe trabalharem.', en: 'Starts the fight backing away, so long-range weapons can work.' },
    mount: 'base', rarity: 'comum', weight: 2, power: 'laser', paint: 'socorro',
    motion: 'passiva', damage: 0, every: 1, reach: 0, passive: { retreat: 3, push: 0.3, reduction: 0.085 },
  },
} as const satisfies Readonly<Record<string, WeaponInfo>>
