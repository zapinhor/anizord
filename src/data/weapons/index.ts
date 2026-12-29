import type { RarityId } from '../rarities'
import type { GameText } from '../text'
import { BACK_WEAPONS } from './backs'
import { BASE_WEAPONS } from './bases'
import { HAND_WEAPONS } from './hands'
import type { MountId, WeaponInfo, WeaponSlot } from './types'

export { MOUNT_IDS, MOUNT_OF, WEAPON_SLOTS, type MountId, type WeaponInfo, type WeaponMotion, type WeaponSlot } from './types'

const ALL = { ...HAND_WEAPONS, ...BACK_WEAPONS, ...BASE_WEAPONS }

export type WeaponId = keyof typeof ALL

export const WEAPONS: Readonly<Record<WeaponId, WeaponInfo>> = ALL
export const WEAPON_IDS = Object.keys(ALL) as WeaponId[]

export function isWeaponId(value: unknown): value is WeaponId {
  return typeof value === 'string' && Object.hasOwn(ALL, value)
}

export const isWeaponSlot = (value: unknown): value is WeaponSlot => value === 'bracoDireito' || value === 'bracoEsquerdo' || value === 'cabeca' || value === 'pernas'

export const weaponsOf = (mount: MountId): WeaponId[] => WEAPON_IDS.filter((id) => WEAPONS[id].mount === mount)

/** Armas que seguem trabalhando com o robô de costas no chão: as que giram, as que lançam por cima e as que agem sozinhas. */
export const worksToppled = ({ motion }: WeaponInfo): boolean => motion === 'giro' || motion === 'arco' || motion === 'pulso'

/** Multiplica dano, cura e escudo conforme o nível da arma. */
export const WEAPON_LEVEL = [1, 1.08, 1.17, 1.27, 1.38] as const

/** Piloto com o poder da arma. */
export const WEAPON_MATCH = 0.08

/** Arma do mesmo conjunto que a peça do tronco. */
export const WEAPON_AFFINITY = 0.12

/** Carga que o robô aguenta: cresce com o nível da peça do tronco. */
export const LOAD = { base: 12, perLevel: 1 } as const

/** Mão vazia também briga, mas pouco. */
export const FISTS: WeaponInfo = {
  label: { pt: 'Punho', en: 'Fist' },
  text: { pt: 'Sem arma, vai no soco mesmo.', en: 'No weapon, so punches it is.' },
  mount: 'mao', rarity: 'comum', weight: 0, power: 'ataque', paint: 'guardiao',
  motion: 'estocada', damage: 7, every: 1.3, reach: 1.5, wind: 0.18,
}

export const MOUNT_LABELS: Readonly<Record<MountId, GameText>> = {
  mao: { pt: 'Mão', en: 'Hand' },
  costas: { pt: 'Costas', en: 'Back' },
  base: { pt: 'Base', en: 'Base' },
}

export const WEAPON_SLOT_LABELS: Readonly<Record<WeaponSlot, GameText>> = {
  bracoDireito: { pt: 'Mão direita', en: 'Right hand' },
  bracoEsquerdo: { pt: 'Mão esquerda', en: 'Left hand' },
  cabeca: { pt: 'Costas', en: 'Back' },
  pernas: { pt: 'Base', en: 'Base' },
}

/** Armas com que todo jogador começa: uma de cada encaixe, sorteada entre as comuns. */
export const isStarter = (id: WeaponId): boolean => WEAPONS[id].rarity === ('comum' satisfies RarityId)
