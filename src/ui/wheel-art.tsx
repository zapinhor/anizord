import type { ReactNode, Ref } from 'react'
import { WHEEL, type WheelPrize } from '@/data/wheel'

const INK = '#181324'
export const SLICE = 360 / WHEEL.length
const RADIUS = 190
const CENTER = 200

const at = (degrees: number, radius: number) => {
  const angle = ((degrees - 90) * Math.PI) / 180
  return `${(CENTER + radius * Math.cos(angle)).toFixed(2)} ${(CENTER + radius * Math.sin(angle)).toFixed(2)}`
}

const coin = (x: number) => (
  <g key={x} transform={`translate(${x} 0)`}>
    <circle r="19" fill="#FFC01C" />
    <path d="M0-10l3 6 7 1-5 4 1 7-6-3-6 3 1-7-5-4 7-1z" fill="#7A4B00" stroke="none" />
  </g>
)

/** Símbolo de cada prêmio, centrado em 0,0 e com uns 60 de largura. */
const GLYPHS: Readonly<Record<WheelPrize['id'], ReactNode>> = {
  devolve: coin(0),
  dobro: [coin(-13), coin(13)],
  nada: <path d="M-15-15l30 30M15-15l-30 30" strokeWidth="11" stroke={INK} />,
  caixa: (
    <>
      <path d="M-20-8h40v28h-40z" fill="#C97F10" />
      <path d="M-25-22h50v14h-50z" fill="#FFF0D2" />
      <path d="M-14-22l-7 14M2-22l-7 14M18-22l-7 14" />
    </>
  ),
  universo: (
    <>
      <circle r="24" fill="#241A5E" />
      <path d="M-15 6c4 12 24 10 26-4s-12-18-20-10-2 18 7 14" stroke="#FFF0D2" strokeWidth="5" fill="none" />
    </>
  ),
  brilhante: (
    <>
      <path d="M-17-24h34v48h-34z" fill="#FFF0D2" />
      <path d="M0-14l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#FF93D2" strokeWidth="3" />
    </>
  ),
  coringa: (
    <>
      <path d="M-22 14l-4-30 14 11 12-19 12 19 14-11-4 30z" fill="#FFF0D2" />
      <path d="M-22 14h44v9h-44z" fill="#FF5924" />
    </>
  ),
  especial: (
    <>
      <path d="M0-27l22 20-22 34-22-34z" fill="#fff" />
      <path d="M-22-7h44M0-27l-8 20 8 34 8-34z" strokeWidth="3" />
    </>
  ),
}

/** A roda, no traço do jogo. O primeiro prêmio fica no alto; os outros seguem no sentido do relógio. */
export function WheelArt({ wheel, className = '' }: { wheel?: Ref<SVGGElement>; className?: string }) {
  return (
    <svg viewBox="-6 -22 412 434" aria-hidden="true" className={className} fill="none" stroke={INK} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
      <circle cx={CENTER} cy={CENTER + 7} r={RADIUS + 11} fill={INK} />
      <circle cx={CENTER} cy={CENTER} r={RADIUS + 11} fill="#FF5924" />
      <g ref={wheel} style={{ transformBox: 'view-box', transformOrigin: `${CENTER}px ${CENTER}px` }}>
        {WHEEL.map(({ id, color }, index) => {
          const [from, to] = [(index - 0.5) * SLICE, (index + 0.5) * SLICE]
          return (
            <g key={id}>
              <path d={`M${CENTER} ${CENTER}L${at(from, RADIUS)}A${RADIUS} ${RADIUS} 0 0 1 ${at(to, RADIUS)}z`} fill={color} />
              <g transform={`rotate(${index * SLICE} ${CENTER} ${CENTER}) translate(${CENTER} 76) scale(1.25)`} strokeWidth="4">
                {GLYPHS[id]}
              </g>
            </g>
          )
        })}
        {WHEEL.map(({ id }, index) => {
          const [x, y] = at((index - 0.5) * SLICE, RADIUS).split(' ')
          return <circle key={id} cx={x} cy={y} r="7" fill="#FFF0D2" strokeWidth="4" />
        })}
      </g>
      <circle cx={CENTER} cy={CENTER} r="32" fill="#FFF0D2" />
      <circle cx={CENTER} cy={CENTER} r="13" fill="#FF5924" />
      <path d={`M${CENTER - 20}-14h40l-20 46z`} fill="#fff" />
    </svg>
  )
}
