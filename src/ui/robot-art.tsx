'use client'

import type { SetId } from '@/data/sets'
import type { SlotId } from '@/data/slots'
import { SLOT_IDS } from '@/data/slots'
import { partSvg, robotSvg, type SetBySlot } from '@/render/svg'

const urls = new Map<string, string>()

/** Endereço do desenho. Cada um é feito uma vez e reaproveitado em toda a tela. */
function urlOf(key: string, draw: () => string): string {
  let url = urls.get(key)
  if (!url) {
    url = `data:image/svg+xml,${encodeURIComponent(draw())}`
    urls.set(key, url)
  }
  return url
}

export function RobotArt({ sets, label, className = '' }: { sets: SetBySlot; label: string; className?: string }) {
  const src = urlOf(SLOT_IDS.map((slot) => sets[slot]).join('-'), () => robotSvg(sets, 'width="640" height="640"'))
  // eslint-disable-next-line @next/next/no-img-element -- desenho feito pelo próprio jogo, sem arquivo para otimizar
  return <img src={src} alt={label} width={640} height={640} className={`h-auto max-w-full ${className}`} />
}

export function PartArt({ set, slot, className = '' }: { set: SetId; slot: SlotId; className?: string }) {
  const src = urlOf(`${set}:${slot}`, () => partSvg(set, slot, 'width="200" height="200"'))
  // eslint-disable-next-line @next/next/no-img-element -- idem
  return <img src={src} alt="" width={200} height={200} className={`h-auto max-w-full ${className}`} />
}
