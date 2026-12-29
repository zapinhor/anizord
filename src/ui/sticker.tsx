'use client'

import { STICKER_IDS, STICKERS, isSticker, type Sticker, type StickerId } from '@/data/stickers'
import { FRIENDS } from '@/i18n/social'
import { useLang } from '@/i18n/use-lang'

const INK = '#181324'

/** Contorno de cada balão, numa tela de 160 por 100. */
const SHAPES: Readonly<Record<Sticker['shape'], string>> = {
  estouro: 'M80 4l13 17 24-13 0 21 34-5-16 20 21 9-24 11 13 20-31-5-3 18-22-12-14 13-12-15-26 10 2-19-32 2 17-18L4 48l24-9L12 17l33 6 3-17 20 13z',
  balao: 'M22 10h116a14 14 0 0 1 14 14v36a14 14 0 0 1-14 14H72L48 95l3-21H22A14 14 0 0 1 8 60V24a14 14 0 0 1 14-14z',
  nuvem: 'M44 78a20 20 0 0 1-22-22A18 18 0 0 1 30 24 22 22 0 0 1 66 15a24 24 0 0 1 44 2 20 20 0 0 1 28 22 18 18 0 0 1-8 34 24 24 0 0 1-34 6 28 28 0 0 1-38 1l-20 15z',
  placa: 'M12 20l136-10 4 62-134 18z',
}

/** Figurinha: grito de quadrinho desenhado por código. O texto segue o idioma de quem vê. */
export function StickerArt({ id, className = '' }: { id: StickerId; className?: string }) {
  const { t } = useLang()
  const { text, color, shape } = STICKERS[id]
  const word = t(text)
  const size = Math.min(34, 215 / word.length)
  return (
    <svg viewBox="-4 -4 168 108" role="img" aria-label={word} className={`h-auto ${className}`} strokeLinejoin="round">
      <path d={SHAPES[shape]} transform="translate(4 5)" fill={INK} stroke={INK} strokeWidth="7" />
      <path d={SHAPES[shape]} fill={color} stroke={INK} strokeWidth="6" />
      <text x="80" y={shape === 'balao' ? 42 : 47} dominantBaseline="central" textAnchor="middle" transform="rotate(-5 80 47)" fill="#fff" stroke={INK} strokeWidth="7" paintOrder="stroke" style={{ font: `700 ${size}px var(--font-display)` }}>
        {word}
      </text>
    </svg>
  )
}

/** Figurinha que veio do banco: se esta versão não a conhece, não mostra nada. */
export function Sticked({ id, className }: { id: string | null; className?: string }) {
  return isSticker(id) ? <StickerArt id={id} className={className} /> : null
}

/** Escolhe uma. Com `value`, um segundo toque tira a escolha. */
export function StickerPicker({ value = null, disabled, onPick }: { value?: StickerId | null; disabled?: boolean; onPick: (id: StickerId | null) => void }) {
  const { t } = useLang()
  return (
    <ul aria-label={t(FRIENDS.stickers)} className="flex max-w-full gap-1 overflow-x-auto p-2">
      {STICKER_IDS.map((id) => (
        <li key={id} className="shrink-0">
          <button
            type="button"
            disabled={disabled}
            aria-pressed={value === id}
            onClick={() => onPick(value === id ? null : id)}
            className={`flex min-h-11 w-20 cursor-pointer items-center rounded-lg p-1 transition-transform hover:z-10 hover:scale-125 disabled:opacity-50 ${value === id ? 'bg-energy/30 outline-3 outline-energy' : ''}`}
          >
            <StickerArt id={id} className="w-full" />
          </button>
        </li>
      ))}
    </ul>
  )
}
