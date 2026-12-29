import type { ReactNode } from 'react'
import type { Post } from '@/data/posts'

const INK = '#181324'

/** Padaria: forno aceso no meio, pães na prateleira e o balcão. */
const bakery = (
  <>
    <path d="M0 0h640v360H0z" fill="#F6B26B" />
    <path d="M0 0h640v70H0z" fill="#E88A4A" />
    {Array.from({ length: 8 }, (_, index) => (
      <path key={index} d={`M${index * 80} 0h80v52a40 26 0 0 1-80 0z`} fill={index % 2 ? '#FFF0D2' : '#FF5924'} />
    ))}
    <path d="M30 150h150v12H30zM460 150h150v12H460z" fill="#8C4A17" />
    {[42, 88, 134, 472, 518, 564].map((x) => (
      <path key={x} d={`M${x} 150c-8-34 48-34 38 0zM${x + 9} 134l6 8M${x + 20} 131l5 9`} fill="#E0A066" />
    ))}
    <path d="M214 330V170a106 86 0 0 1 212 0v160z" fill="#D23421" />
    <path d="M214 196h212M214 240h40M386 240h40M214 284h40M386 284h40M320 84v28M262 100l12 24M378 100l-12 24" />
    <path d="M254 330V206a66 62 0 0 1 132 0v124z" fill="#3A1B22" />
    <path d="M270 330c-6-46 18-52 16-88 26 18 20 36 34 44 2-24 14-34 12-54 34 24 26 60 38 98z" fill="#FF7A1F" />
    <path d="M296 330c-2-26 14-30 18-52 22 18 24 30 28 52z" fill="#FFE672" />
    <path d="M0 300h640v60H0z" fill="#8C4A17" />
    <path d="M0 300h640v16H0z" fill="#E0A066" />
  </>
)

/** Antena: chão da Lua, prato gigante e sinais chegando do espaço. */
const antenna = (
  <>
    <path d="M0 0h640v360H0z" fill="#241A5E" />
    <path d="M0 0h640v120L0 210z" fill="#3B2A8C" stroke="none" />
    {[[40, 50], [118, 104], [210, 34], [420, 40], [520, 120], [596, 58], [470, 190], [84, 180]].map(([x = 0, y = 0]) => (
      <path key={`${x}-${y}`} d={`M${x} ${y - 9}l3 6 6 3-6 3-3 6-3-6-6-3 6-3z`} fill="#FFF0D2" stroke="none" />
    ))}
    <circle cx="548" cy="92" r="42" fill="#5BB8FF" />
    <path d="M520 74c18-14 30 6 44-6 10 18-14 20-10 34-20 4-38-8-34-28zM566 104c10-6 16 2 18 6l-14 14z" fill="#1FB873" strokeWidth="4" />
    <path d="M0 300c90-54 170-24 250-34s210-46 390 20v74H0z" fill="#C9BBC6" />
    <path d="M60 318a34 10 0 0 0 68 0 34 10 0 0 0-68 0zM470 312a44 12 0 0 0 88 0 44 12 0 0 0-88 0z" fill="#877887" />
    <path d="M286 290l24-96h20l24 96z" fill="#877887" />
    <path d="M296 250h48M302 222h36" />
    <path d="M196 96c-18 84 62 146 150 122z" fill="#FFF0D2" />
    <path d="M196 96c40-6 142 60 150 122-70-10-140-64-150-122z" fill="#E0C7A5" />
    <path d="M270 160l54-66" strokeWidth="9" />
    <circle cx="328" cy="90" r="13" fill="#FF5924" />
    <path d="M356 66a44 44 0 0 1 4 50M378 48a72 72 0 0 1 6 84M402 30a102 102 0 0 1 8 118" stroke="#53FFDF" strokeWidth="9" />
  </>
)

/** Fundição: vulcão ao fundo e o caldeirão despejando metal. */
const foundry = (
  <>
    <path d="M0 0h640v360H0z" fill="#5C1236" />
    <path d="M0 0h640v96L0 160z" fill="#83243B" stroke="none" />
    <path d="M150 0c-20 40 40 50 30 90 40-8 60-40 40-90zM420 0c30 30-10 50 10 84 40-14 50-50 36-84z" fill="#443750" />
    <path d="M40 320L230 96h90l200 224z" fill="#573038" />
    <path d="M230 96h90c14 40-10 44 6 84-34 4-22 40-46 44-20-24 4-52-26-66-14-24-10-44-24-62z" fill="#FF7A1F" />
    <path d="M252 96h46c4 26-10 34-4 56-22-6-34-30-42-56z" fill="#FFE672" />
    <path d="M440 0v96M560 0v96" stroke="#877887" strokeWidth="9" strokeDasharray="14 8" />
    <path d="M412 96h176l-24 104H436z" fill="#877887" />
    <path d="M400 84h200v24H400z" fill="#C9BBC6" />
    <path d="M470 200h34l12 104h-58z" fill="#FFC01C" />
    <path d="M0 300c80-18 130 14 210 0s130 12 220-2 140 14 210 0v62H0z" fill="#FF7A1F" />
    <path d="M0 322c90-14 150 14 240 0s180 14 400-2v40H0z" fill="#FFC01C" stroke="none" />
    {[[60, 270], [360, 260], [600, 250], [386, 60], [214, 60]].map(([x = 0, y = 0]) => (
      <circle key={`${x}-${y}`} cx={x} cy={y} r="8" fill="#FFE672" strokeWidth="4" />
    ))}
  </>
)

/** Raios de um fogo de artifício, em volta de um ponto. */
const firework = (x: number, y: number, reach: number, color: string) => (
  <g key={`${x}-${y}`} stroke={color} strokeWidth="8">
    {Array.from({ length: 12 }, (_, index) => {
      const angle = (index * Math.PI) / 6
      const from = reach * (index % 2 ? 0.35 : 0.45)
      const to = reach * (index % 2 ? 0.75 : 1)
      return <path key={index} d={`M${(x + Math.cos(angle) * from).toFixed(1)} ${(y + Math.sin(angle) * from).toFixed(1)}L${(x + Math.cos(angle) * to).toFixed(1)} ${(y + Math.sin(angle) * to).toFixed(1)}`} />
    })}
    <circle cx={x} cy={y} r="7" fill="#FFF0D2" stroke="none" />
  </g>
)

/** Virada: fogos sobre o mar, guarda-sol e a mesa na areia. */
const newYear = (
  <>
    <path d="M0 0h640v360H0z" fill="#1B1450" />
    <path d="M0 0h640v70L0 150z" fill="#2E2280" stroke="none" />
    {firework(150, 88, 70, '#FF93D2')}
    {firework(330, 66, 58, '#FFC01C')}
    {firework(500, 104, 78, '#53FFDF')}
    <path d="M330 130c-6 40 4 70 0 100M150 164c-4 24 2 46 0 66M500 188c4 16-2 30 0 42" stroke="#FFF0D2" strokeWidth="4" strokeDasharray="4 12" />
    <path d="M0 226h640v70H0z" fill="#2A6FC9" />
    <path d="M40 246h70M150 262h50M260 244h90M400 264h60M500 246h90" stroke="#5BB8FF" strokeWidth="7" />
    <path d="M0 284c80-20 150 12 240 0s170-16 400 4v72H0z" fill="#E0C7A5" />
    <path d="M118 312V206" stroke={INK} strokeWidth="14" />
    <path d="M118 312V206" stroke="#FFF0D2" strokeWidth="5" />
    <path d="M36 222a84 58 0 0 1 164 0z" fill="#FF5924" />
    <path d="M90 222c0-34 12-52 28-56 16 4 28 22 28 56z" fill="#FFF0D2" />
    <path d="M438 330v-42M568 330v-42" strokeWidth="9" />
    <path d="M414 276h180v16H414z" fill="#8C4A17" />
    <path d="M440 276c0-24 50-24 50 0z" fill="#FFE672" />
    <path d="M524 276v-34l6-12v-14h10v14l6 12v34z" fill="#1FB873" />
    <path d="M560 276v-22h22v22z" fill="#FF93D2" />
  </>
)

const SCENES: Readonly<Record<Post['id'], ReactNode>> = { padaria: bakery, antena: antenna, fundicao: foundry, virada: newYear }

/** Cenário de um posto, no traço do jogo. */
export function PostScene({ id, className = '' }: { id: Post['id']; className?: string }) {
  return (
    <svg viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={className} fill="none" stroke={INK} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round">
      {SCENES[id]}
    </svg>
  )
}
