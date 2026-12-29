import { BOOST_IDS } from '@/data/prestige'
import { SLOT_IDS, type SlotId } from '@/data/slots'
import type { RobotBuild } from './robot'
import { fromSnapshot, toSnapshot, type SnapshotSlot } from './snapshot'

/** Um robô cabe folgado nisto. Link maior é lixo. */
const MAX_LENGTH = 1000
const NAME = /^[A-Za-z0-9À-ÖØ-öø-ÿ .'-]{2,24}$/

function toBase64Url(text: string): string {
  const binary = Array.from(new TextEncoder().encode(text), (byte) => String.fromCharCode(byte)).join('')
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

function fromBase64Url(code: string): string {
  const binary = atob(code.replaceAll('-', '+').replaceAll('_', '/'))
  return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)))
}

/** Peças que aceitam kit. */
const TUNED = ['tronco', 'cabeca'] as const satisfies readonly SlotId[]
const EXTRAS = BOOST_IDS.length + TUNED.length

/** Robô escrito em um código curto para ir no link. */
export function encodeChallenge(build: RobotBuild): string {
  const { name, slots, boost } = toSnapshot(build)
  // Bônus de prestígio e melhorias dos kits vão no fim, só quando existem.
  const extras = [...BOOST_IDS.map((id) => boost?.[id] ?? 0), ...TUNED.map((slot) => slots[slot].partTune ?? 0)]
  return toBase64Url(JSON.stringify([name, ...SLOT_IDS.map((slot) => [slots[slot].pilot, slots[slot].pilotLevel, slots[slot].part, slots[slot].partLevel, ...(slots[slot].weapon ? [slots[slot].weapon, slots[slot].weaponLevel, ...(slots[slot].weaponTune ? [slots[slot].weaponTune] : [])] : [])]), ...(extras.some((value) => value > 0) ? [extras] : [])]))
}

/** Lê o código de um link. O link pode vir de qualquer um: tudo é conferido, e o que não puder lutar vira null. */
export function decodeChallenge(code: string): RobotBuild | null {
  if (code.length === 0 || code.length > MAX_LENGTH || !/^[\w-]+$/.test(code)) return null
  try {
    const data: unknown = JSON.parse(fromBase64Url(code))
    if (!Array.isArray(data) || ![SLOT_IDS.length + 1, SLOT_IDS.length + 2].includes(data.length)) return null
    const [name, ...entries] = data as unknown[]
    if (typeof name !== 'string' || !NAME.test(name)) return null
    const extras = data.length > SLOT_IDS.length + 1 ? entries[SLOT_IDS.length] : new Array<number>(EXTRAS).fill(0)
    if (!Array.isArray(extras) || extras.length !== EXTRAS) return null
    const slots = {} as Record<SlotId, SnapshotSlot>
    for (const [index, slot] of SLOT_IDS.entries()) {
      const entry = entries[index]
      // Quatro valores: sem arma. Seis: com arma. Sete: com arma afinada.
      if (!Array.isArray(entry) || ![4, 6, 7].includes(entry.length)) return null
      const [pilot, pilotLevel, part, partLevel, weapon, weaponLevel, weaponTune] = entry as [number, number, SnapshotSlot['part'], number, SnapshotSlot['weapon'], number | undefined, number | undefined]
      slots[slot] = { pilot, pilotLevel, part, partLevel, ...(entry.length > 4 ? { weapon, weaponLevel } : {}), ...(entry.length === 7 ? { weaponTune } : {}) }
    }
    for (const [index, slot] of TUNED.entries()) slots[slot] = { ...slots[slot], partTune: extras[BOOST_IDS.length + index] }
    return fromSnapshot({ name, slots, boost: Object.fromEntries(BOOST_IDS.map((id, index) => [id, extras[index]])) })
  } catch {
    return null
  }
}
