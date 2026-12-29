import type { WeaponInfo } from './types'

/** Armas das costas. */
export const BACK_WEAPONS = {
  torreta: {
    label: { pt: 'Torreta', en: 'Turret' },
    text: { pt: 'Atira sozinha o tempo todo.', en: 'Shoots by itself, all the time.' },
    mount: 'costas', rarity: 'comum', weight: 3, power: 'laser', paint: 'guardiao',
    motion: 'tiro', damage: 11, every: 0.95, reach: 12, wind: 0.08, flight: 20,
  },
  moinho: {
    label: { pt: 'Pá de moinho', en: 'Windmill blade' },
    text: { pt: 'Um braço enorme que dá a volta no robô e bate a cada giro.', en: 'A huge arm that swings around the mecha and hits every turn.' },
    mount: 'costas', rarity: 'comum', weight: 3, power: 'ataque', paint: 'relampago',
    motion: 'giro', damage: 18.5, every: 1.4, reach: 2.2,
  },
  fumaca: {
    label: { pt: 'Cortina de fumaça', en: 'Smoke screen' },
    text: { pt: 'O rival passa a errar bem mais.', en: 'The rival starts missing a lot more.' },
    mount: 'costas', rarity: 'comum', weight: 2, power: 'velocidade', paint: 'campanario',
    motion: 'pulso', damage: 0, every: 4.5, reach: 12, wind: 0.2, first: 1.5, blind: { amount: 0.22, seconds: 3 },
  },
  misseis: {
    label: { pt: 'Lança-mísseis', en: 'Missile rack' },
    text: { pt: 'Três mísseis por cima do escudo.', en: 'Three missiles over the top of any shield.' },
    mount: 'costas', rarity: 'raro', weight: 4, power: 'laser', paint: 'farol',
    motion: 'arco', damage: 16, every: 3, reach: 12, wind: 0.2, shots: 3, flight: 9, pierce: true, first: 0.6, recoil: 0.35,
  },
  morteiro: {
    label: { pt: 'Morteiro', en: 'Mortar' },
    text: { pt: 'Uma bala enorme que demora a cair, e cai.', en: 'One huge shell that takes its time to land, and lands.' },
    mount: 'costas', rarity: 'raro', weight: 4, power: 'resistencia', paint: 'espectro',
    motion: 'arco', damage: 46, every: 3.2, reach: 12, wind: 0.3, flight: 6, pierce: true, knock: 0.4, first: 0.8, recoil: 0.5,
  },
  gerador: {
    label: { pt: 'Gerador de barreira', en: 'Barrier generator' },
    text: { pt: 'Liga um campo de força de tempos em tempos.', en: 'Switches a force field on every now and then.' },
    mount: 'costas', rarity: 'raro', weight: 4, power: 'resistencia', paint: 'guardiao',
    motion: 'pulso', damage: 0, every: 4.6, reach: 12, wind: 0.15, first: 0.8, guard: { amount: 0.42, seconds: 3 },
  },
  reparo: {
    label: { pt: 'Kit de reparo', en: 'Repair kit' },
    text: { pt: 'Solda o casco no meio da briga.', en: 'Welds the hull in the middle of the fight.' },
    mount: 'costas', rarity: 'raro', weight: 3, power: 'cura', paint: 'socorro',
    motion: 'pulso', damage: 0, every: 2.6, reach: 12, wind: 0.2, first: 3, heal: 0.056,
  },
  drone: {
    label: { pt: 'Drone', en: 'Drone' },
    text: { pt: 'Voa em volta e atira por cima do escudo.', en: 'Flies around and shoots over the shield.' },
    mount: 'costas', rarity: 'epico', weight: 4, power: 'velocidade', paint: 'curinga',
    motion: 'tiro', damage: 13, every: 0.75, reach: 12, wind: 0.05, flight: 24, pierce: true,
  },
  bobina: {
    label: { pt: 'Bobina de raio', en: 'Lightning coil' },
    text: { pt: 'Descarrega em quem chegar perto e trava as armas dele.', en: 'Zaps whoever gets close and jams their weapons.' },
    mount: 'costas', rarity: 'epico', weight: 5, power: 'magia', paint: 'relampago',
    motion: 'feixe', damage: 26.5, every: 1.9, reach: 4, wind: 0.15, stun: 0.14, pierce: true,
  },
  sino: {
    label: { pt: 'Sino sônico', en: 'Sonic bell' },
    text: { pt: 'A badalada machuca e deixa o rival fraco.', en: 'The toll hurts and leaves the rival weak.' },
    mount: 'costas', rarity: 'epico', weight: 4, power: 'magia', paint: 'campanario',
    motion: 'pulso', damage: 24, every: 2.8, reach: 5, wind: 0.3, pierce: true, weaken: { amount: 0.25, seconds: 2.2 },
  },
  satelite: {
    label: { pt: 'Canhão orbital', en: 'Orbital cannon' },
    text: { pt: 'Chama um raio do céu. Demora, mas o céu atende.', en: 'Calls a beam from the sky. It takes a while, but the sky answers.' },
    mount: 'costas', rarity: 'lendario', weight: 6, power: 'magia', paint: 'socorro',
    motion: 'feixe', damage: 148, every: 4.4, reach: 12, wind: 0.8, first: 2.4, pierce: true,
  },
} as const satisfies Readonly<Record<string, WeaponInfo>>
