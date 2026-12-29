import { points, type Point } from '../geometry'
import type { Paint } from '../palette'
import type { Pen } from '../pen'

/**
 * Como a camada se mexe na luta:
 * - fixa: acompanha o robô. - bate: gira junto com o golpe. - estoca: avança e volta.
 * - volta: uma volta inteira por uso, apontando para o rival na hora do acerto.
 * - gira: disco que roda sem parar. - fura: cone que vibra como se rodasse no próprio eixo.
 * - varre: barra deitada que gira no plano do chão. - coice: recua no tiro.
 * - sai: parte que é atirada e volta. - voa: flutua. - chama: labareda que tremula. - mola: estica quando o robô pula.
 */
export type WeaponMove = 'fixa' | 'bate' | 'estoca' | 'volta' | 'gira' | 'fura' | 'varre' | 'coice' | 'sai' | 'voa' | 'chama' | 'mola'

export interface WeaponLayer {
  readonly move: WeaponMove
  /** Centro do giro. */
  readonly pivot?: Point
  readonly draw: (pen: Pen, paint: Paint) => void
}

/**
 * Arma desenhada em volta da origem, apontando para a direita, na escala do quadro de 640.
 * Mão: a origem é o punho. Costas: o alto da mochila. Base: o chão, no meio do robô.
 */
export interface WeaponArt {
  readonly layers: readonly WeaponLayer[]
  /** De onde sai o tiro, o feixe ou a onda. */
  readonly muzzle: Point
  /** Inclinação de descanso, em graus. */
  readonly rest?: number
  /** Passa na frente do robô inteiro, presa no peito. */
  readonly front?: boolean
}

/** Roda dentada. */
export function gear(x: number, y: number, radius: number, teeth: number, depth = 0.24): string {
  return Array.from({ length: teeth * 2 }, (_, index) => {
    const reach = index % 2 === 0 ? radius : radius * (1 - depth)
    // Dente inclinado, como o de serra.
    const angle = ((index + (index % 2 === 0 ? 0.55 : 0)) / teeth) * Math.PI
    return `${(x + Math.cos(angle) * reach).toFixed(1)},${(y + Math.sin(angle) * reach).toFixed(1)}`
  }).join(' ')
}

/** Cabo reto da largura pedida. */
export const rod = (from: number, to: number, half: number, y = 0): string => `${from},${y - half} ${to},${y - half} ${to},${y + half} ${from},${y + half}`

/** Mesmo desenho em outro lugar. */
export const moved = (shape: string, x: number, y: number): string => points(shape).map(([px, py]) => `${px + x},${py + y}`).join(' ')
