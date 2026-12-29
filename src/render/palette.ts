import { parseSkin, type EditionId, type Skin } from '@/data/editions'
import type { SetId } from '@/data/sets'

/** Cores fixas da direção de arte "Mechas em quadrinhos". */
export const INK = '#181324'
export const JOINT = '#443750'
export const STEEL = '#877887'
export const CREAM = '#FFF0CD'
export const ENERGY = { deep: '#0396A4', base: '#00C2C6', light: '#53FFDF', core: '#B4FFE9' } as const

/** Três tons chapados de uma placa: sombra, cor local e luz. */
export interface Family {
  readonly shade: string
  readonly base: string
  readonly light: string
}

export const IVORY: Family = { shade: '#AE8D86', base: '#E0C7A5', light: '#FFF0CD' }
export const IVORY_FAR: Family = { shade: '#5C4552', base: '#AE8D86', light: '#E0C7A5' }
export const METAL: Family = { shade: '#2A2136', base: '#443750', light: '#877887' }
export const PLATE: Family = { shade: '#443750', base: '#877887', light: '#E0C7A5' }

/** Pintura de cada set, da sombra até a luz. A tinta, as juntas e as luzes não mudam. */
const PAINT: Readonly<Record<SetId, readonly [shade: string, deep: string, base: string, light: string]>> = {
  guardiao: ['#232A6B', '#2348B8', '#2F72EE', '#6DB2FF'],
  perfurador: ['#83243B', '#D23421', '#FF5924', '#FF9632'],
  relampago: ['#8C4A17', '#DB8A12', '#FFC01C', '#FFE672'],
  farol: ['#5C1236', '#A5173A', '#E0294A', '#FF7468'],
  campanario: ['#3B1F6E', '#5B32AE', '#8450E6', '#BB8CFF'],
  espectro: ['#2C4024', '#55782A', '#86B133', '#CFE860'],
  socorro: ['#0F4A42', '#138059', '#1FB873', '#7FE59A'],
  curinga: ['#6B1660', '#B3248C', '#F03FAE', '#FF93D2'],
}

export interface Paint {
  readonly near: Family
  /** Lado distante do robô: a mesma tinta, um tom mais escura. */
  readonly far: Family
}

/** Pintura das especiais: cobre a do set, para a peça mudar de cara no robô também. */
const EDITION_PAINT: Readonly<Record<EditionId, readonly [shade: string, deep: string, base: string, light: string]>> = {
  aurora: ['#5A35B0', '#1C8FA8', '#35D9A6', '#FFB0EC'],
  blindada: ['#2B3547', '#56657E', '#8EA2BD', '#EAF3FC'],
  magma: ['#FF6A1A', '#3A1B22', '#573038', '#FFC01C'],
  eclipse: ['#0B0616', '#22123F', '#3B2170', '#D07BFF'],
}

export function paintOf(skin: Skin): Paint {
  const { set, edition } = parseSkin(skin)
  const [shade, deep, base, light] = edition ? EDITION_PAINT[edition] : PAINT[set]
  return { near: { shade, base, light }, far: { shade, base: deep, light: base } }
}
