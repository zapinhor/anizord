import type { KitId } from '@/data/kits'
import { KITS } from '@/data/kits'

/** O desenho da tampa: raio de impacto, placa e bateria. */
const SIGNS: Readonly<Record<KitId, string>> = {
  ataque: 'M60 44l5 11 12-4-6 11 10 8-13 1 0 13-8-10-8 10 0-13-13-1 10-8-6-11 12 4z',
  casco: 'M42 48h36v16c0 12-9 19-18 23-9-4-18-11-18-23z',
  energia: 'M66 43L45 68h13l-5 20 22-27H61z',
}

/** Caixa de ferramentas do kit, no traço grosso do jogo. */
export function KitArt({ kit, className = '' }: { kit: KitId; className?: string }) {
  return (
    <svg viewBox="0 0 120 112" aria-hidden="true" className={className} strokeLinejoin="round" strokeLinecap="round">
      <path d="M42 28V16h36v12" fill="none" stroke="#0A0A14" strokeWidth="14" />
      <path d="M42 28V16h36v12" fill="none" stroke="#C9D2E3" strokeWidth="5" />
      <path d="M12 30l8-6h80l8 6v64l-6 8H18l-6-8z" fill={KITS[kit].color} stroke="#0A0A14" strokeWidth="5" />
      <path d="M96 26h4l8 6v62l-6 8h-8z" fill="#0A0A14" opacity=".28" />
      <path d="M18 34h62" stroke="#fff" strokeWidth="4" opacity=".6" />
      <path d="M12 40h22M86 40h22" stroke="#0A0A14" strokeWidth="4" />
      <path d="M26 34h10v14H26zM84 34h10v14H84z" fill="#FFF3D6" stroke="#0A0A14" strokeWidth="4" />
      <circle cx="60" cy="66" r="29" fill="#FFF3D6" stroke="#0A0A14" strokeWidth="5" />
      <path d={SIGNS[kit]} fill={KITS[kit].color} stroke="#0A0A14" strokeWidth="4" />
    </svg>
  )
}
