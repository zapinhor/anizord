import type { GameText } from '@/data/text'
import type { WeaponMotion } from '@/data/weapons'

export const WEAPON = {
  title: { pt: 'Armas', en: 'Weapons' },
  arsenal: { pt: 'Arsenal', en: 'Arsenal' },
  arsenalNote: { pt: 'Toque numa arma para ver o que ela faz.', en: 'Tap a weapon to see what it does.' },
  mount: { pt: 'Vai em', en: 'Goes on' },
  motion: { pt: 'Como age', en: 'How it works' },
  damage: { pt: 'Dano', en: 'Damage' },
  hit: { pt: '{damage} a cada {every} s', en: '{damage} every {every} s' },
  hits: { pt: '{shots}× {damage} a cada {every} s', en: '{shots}× {damage} every {every} s' },
  none: { pt: 'Não bate', en: 'Does not hit' },
  reach: { pt: 'Alcance', en: 'Reach' },
  meters: { pt: '{count} m', en: '{count} m' },
  load: { pt: 'Carga', en: 'Load' },
  weighs: { pt: 'Carga {count}', en: 'Load {count}' },
  pilot: { pt: 'Rende mais com piloto de', en: 'Better with pilots of' },
  torso: { pt: 'Rende mais com o tronco', en: 'Better with the torso' },
  empty: { pt: 'Sem arma', en: 'No weapon' },
} as const satisfies Record<string, GameText>

export const MOTION_LABELS: Readonly<Record<WeaponMotion, GameText>> = {
  golpe: { pt: 'Balança e bate', en: 'Swings and hits' },
  estocada: { pt: 'Fura para a frente', en: 'Thrusts forward' },
  giro: { pt: 'Gira sem parar', en: 'Never stops spinning' },
  contato: { pt: 'Fere quem encosta', en: 'Hurts on contact' },
  jato: { pt: 'Jato contínuo', en: 'Steady stream' },
  tiro: { pt: 'Atira reto', en: 'Shoots straight' },
  arco: { pt: 'Lança por cima', en: 'Lobs over shields' },
  feixe: { pt: 'Feixe na hora', en: 'Instant beam' },
  pulso: { pt: 'Pulso em volta', en: 'Pulse around it' },
  passiva: { pt: 'Sempre ligada', en: 'Always on' },
}
