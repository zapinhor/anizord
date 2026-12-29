import type { WeaponInfo } from './types'

/** Armas de mão, a da direita e a da esquerda. */
export const HAND_WEAPONS = {
  espada: {
    label: { pt: 'Espada', en: 'Sword' },
    text: { pt: 'Corta rápido e sem firula.', en: 'Cuts fast, no frills.' },
    mount: 'mao', rarity: 'comum', weight: 3, power: 'ataque', paint: 'relampago',
    motion: 'golpe', damage: 13.8, every: 1.15, reach: 2, wind: 0.22,
  },
  marreta: {
    label: { pt: 'Marreta', en: 'Sledgehammer' },
    text: { pt: 'Lenta, pesada e empurra quem leva.', en: 'Slow, heavy and it shoves whoever it hits.' },
    mount: 'mao', rarity: 'comum', weight: 3, power: 'resistencia', paint: 'guardiao',
    motion: 'golpe', damage: 27.5, every: 2.2, reach: 1.8, wind: 0.42, knock: 0.5,
  },
  machado: {
    label: { pt: 'Machado', en: 'Axe' },
    text: { pt: 'O corte continua doendo depois da pancada.', en: 'The cut keeps hurting after the blow.' },
    mount: 'mao', rarity: 'comum', weight: 3, power: 'maldicao', paint: 'espectro',
    motion: 'golpe', damage: 12, every: 1.7, reach: 1.9, wind: 0.32, burn: { damage: 8, seconds: 2 },
  },
  lanca: {
    label: { pt: 'Lança', en: 'Lance' },
    text: { pt: 'Alcança antes de todo mundo.', en: 'Gets there before everyone else.' },
    mount: 'mao', rarity: 'comum', weight: 2, power: 'velocidade', paint: 'campanario',
    motion: 'estocada', damage: 9, every: 1.35, reach: 3, wind: 0.18,
  },
  broca: {
    label: { pt: 'Broca', en: 'Drill' },
    text: { pt: 'Fura sem parar enquanto estiver encostada, e ignora escudo.', en: 'Drills non-stop while touching, and ignores shields.' },
    mount: 'mao', rarity: 'comum', weight: 3, power: 'ataque', paint: 'perfurador',
    motion: 'contato', damage: 3.7, every: 0.32, reach: 1.6, pierce: true,
  },
  metralhadora: {
    label: { pt: 'Metralhadora', en: 'Machine gun' },
    text: { pt: 'Rajadas de oito tiros, de qualquer distância.', en: 'Eight-shot bursts from any distance.' },
    mount: 'mao', rarity: 'comum', weight: 3, power: 'velocidade', paint: 'farol',
    motion: 'tiro', damage: 3.2, every: 2, reach: 12, wind: 0.2, shots: 8, flight: 22,
  },
  escudo: {
    label: { pt: 'Escudo', en: 'Shield' },
    text: { pt: 'Segura metade do dano que vem de frente, até quebrar.', en: 'Stops half of all frontal damage until it breaks.' },
    mount: 'mao', rarity: 'comum', weight: 3, power: 'resistencia', paint: 'guardiao',
    motion: 'passiva', damage: 0, every: 1, reach: 0, shield: { block: 0.5, hp: 230 },
  },
  serra: {
    label: { pt: 'Serra circular', en: 'Buzz saw' },
    text: { pt: 'Encostou, serrou.', en: 'If it touches, it saws.' },
    mount: 'mao', rarity: 'raro', weight: 4, power: 'ataque', paint: 'curinga',
    motion: 'contato', damage: 5.7, every: 0.28, reach: 1.5,
  },
  mangual: {
    label: { pt: 'Mangual giratório', en: 'Spinning flail' },
    text: { pt: 'A bola não para de girar: cada volta é uma pancada.', en: 'The ball never stops spinning: every turn is a hit.' },
    mount: 'mao', rarity: 'raro', weight: 4, power: 'caos', paint: 'farol',
    motion: 'giro', damage: 16.5, every: 0.85, reach: 2.3,
  },
  escopeta: {
    label: { pt: 'Escopeta', en: 'Shotgun' },
    text: { pt: 'De longe arranha. Encostada, arranca a porta.', en: 'Scratches from afar. Up close it takes the door off.' },
    mount: 'mao', rarity: 'raro', weight: 4, power: 'ataque', paint: 'perfurador',
    motion: 'feixe', damage: 19.5, every: 2.1, reach: 5, wind: 0.25, close: 1.9, knock: 0.35, recoil: 0.3,
  },
  lancaChamas: {
    label: { pt: 'Lança-chamas', en: 'Flamethrower' },
    text: { pt: 'Queima de perto e deixa o casco pegando fogo.', en: 'Burns up close and leaves the hull on fire.' },
    mount: 'mao', rarity: 'raro', weight: 4, power: 'magia', paint: 'perfurador',
    motion: 'jato', damage: 3.4, every: 0.28, reach: 3, burn: { damage: 1.8, seconds: 1.5 },
  },
  garra: {
    label: { pt: 'Garra', en: 'Claw' },
    text: { pt: 'Agarra, puxa e deixa o rival batendo mais fraco.', en: 'Grabs, pulls and leaves the rival hitting softer.' },
    mount: 'mao', rarity: 'raro', weight: 3, power: 'resistencia', paint: 'relampago',
    motion: 'estocada', damage: 13.5, every: 1.8, reach: 2.4, wind: 0.28, knock: -0.8, weaken: { amount: 0.18, seconds: 1.6 },
  },
  bumerangue: {
    label: { pt: 'Bumerangue', en: 'Boomerang' },
    text: { pt: 'Acerta na ida e na volta.', en: 'Hits on the way out and on the way back.' },
    mount: 'mao', rarity: 'raro', weight: 3, power: 'caos', paint: 'curinga',
    motion: 'arco', damage: 13, every: 2, reach: 6, wind: 0.2, shots: 2, flight: 11,
  },
  canhaoLaser: {
    label: { pt: 'Canhão laser', en: 'Laser cannon' },
    text: { pt: 'Um feixe só, que atravessa a arena e o escudo.', en: 'A single beam that goes through the arena and the shield.' },
    mount: 'mao', rarity: 'epico', weight: 5, power: 'laser', paint: 'socorro',
    motion: 'feixe', damage: 52, every: 2.4, reach: 12, wind: 0.5, pierce: true, recoil: 0.4,
  },
  arpao: {
    label: { pt: 'Arpão', en: 'Harpoon' },
    text: { pt: 'Fisga de longe e traz o rival para perto.', en: 'Hooks from afar and reels the rival in.' },
    mount: 'mao', rarity: 'epico', weight: 4, power: 'maldicao', paint: 'guardiao',
    motion: 'tiro', damage: 18.9, every: 2.3, reach: 9, wind: 0.25, flight: 18, knock: -2.4, stun: 0.2,
  },
  chicote: {
    label: { pt: 'Chicote elétrico', en: 'Shock whip' },
    text: { pt: 'Longo, rápido e desliga o rival por um instante.', en: 'Long, quick and shuts the rival off for a moment.' },
    mount: 'mao', rarity: 'epico', weight: 4, power: 'velocidade', paint: 'campanario',
    motion: 'golpe', damage: 14.5, every: 1.6, reach: 3.6, wind: 0.2, stun: 0.14,
  },
  escudoEspinho: {
    label: { pt: 'Escudo de espinhos', en: 'Spiked shield' },
    text: { pt: 'Segura e devolve parte do que segurou.', en: 'Blocks, then gives part of it back.' },
    mount: 'mao', rarity: 'epico', weight: 4, power: 'resistencia', paint: 'espectro',
    motion: 'passiva', damage: 0, every: 1, reach: 0, shield: { block: 0.55, hp: 220, reflect: 0.5 },
  },
  punhoFoguete: {
    label: { pt: 'Punho-foguete', en: 'Rocket fist' },
    text: { pt: 'O soco sai do braço, acerta e volta sozinho.', en: 'The punch leaves the arm, lands and comes home by itself.' },
    mount: 'mao', rarity: 'lendario', weight: 5, power: 'ataque', paint: 'farol',
    motion: 'tiro', damage: 50, every: 2.5, reach: 9, wind: 0.35, flight: 16, knock: 1.1,
  },
  laminaPlasma: {
    label: { pt: 'Lâmina de plasma', en: 'Plasma blade' },
    text: { pt: 'Corta aço, corta escudo e corta conversa.', en: 'Cuts steel, cuts shields and cuts to the chase.' },
    mount: 'mao', rarity: 'lendario', weight: 5, power: 'laser', paint: 'campanario',
    motion: 'golpe', damage: 21.5, every: 0.95, reach: 2.4, wind: 0.16, pierce: true,
  },
} as const satisfies Readonly<Record<string, WeaponInfo>>
