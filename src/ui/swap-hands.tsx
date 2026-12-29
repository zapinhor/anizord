import type { CSSProperties } from 'react'
import type { Item } from '@/net/types'
import { LENGTH, type Beat } from './opening-timeline'
import { FlipCard } from './reveal-card'

/** Os dois lados de uma troca feita. */
export interface Swap {
  readonly give: readonly Item[]
  readonly get: readonly Item[]
  readonly giveLabel: string
  readonly getLabel: string
}

const MOTION: Partial<Readonly<Record<Beat['kind'], string>>> = { cair: 'scene-hand-in', carregar: 'scene-hand-orbit' }

interface HandProps {
  readonly items: readonly Item[]
  readonly label: string
  /** -1: o meu lado, à esquerda ou embaixo. 1: o do outro jogador. */
  readonly side: -1 | 1
  readonly phase: Beat['kind']
}

function Hand({ items, label, side, phase }: HandProps) {
  const shown = phase === 'cair'
  const motion = phase === 'romper' ? (side < 0 ? 'scene-hand-leave' : 'scene-hand-arrive') : (MOTION[phase] ?? 'hidden')
  const length = phase === 'carregar' ? LENGTH.carregar.troca : LENGTH.romper
  return (
    <div className={`scene-hand absolute inset-0 flex items-center justify-center ${motion}`} style={{ '--side': side, '--length': `${length}ms` } as CSSProperties}>
      <div className={`relative aspect-[2/3] ${items.length > 2 ? 'w-[min(6.5rem,24cqh,26cqw)] landscape:w-[min(10rem,13cqw,46cqh)]' : 'w-[min(8.5rem,26cqh,40cqw)] landscape:w-[min(14rem,20cqw,58cqh)]'}`}>
        {items.map((item, index) => {
          const place = index - (items.length - 1) / 2
          return (
            <span
              key={item.id}
              className="absolute inset-0 transition-transform duration-300"
              style={{ transform: shown ? `translate(${place * 60}%, ${Math.abs(place) * 4}%) rotate(${place * 5}deg)` : `rotate(${place * 3}deg)` }}
            >
              <FlipCard item={item} shown={shown} />
            </span>
          )
        })}
        <span className={`absolute bottom-full left-1/2 mb-4 -translate-x-1/2 rounded-md border-3 border-ink bg-cream px-2 text-lg leading-snug font-bold whitespace-nowrap text-ink transition-opacity duration-200 ${shown ? '' : 'opacity-0'}`}>{label}</span>
      </div>
    </div>
  )
}

/** As duas mãos entram, giram em volta do centro com as cartas viradas e se cruzam. */
export function SwapHands({ swap, phase }: { swap: Swap; phase: Beat['kind'] }) {
  return (
    <>
      <Hand items={swap.give} label={swap.giveLabel} side={-1} phase={phase} />
      <Hand items={swap.get} label={swap.getLabel} side={1} phase={phase} />
    </>
  )
}
