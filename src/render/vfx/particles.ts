import { INK } from '../palette'

type Shape = 'estrela' | 'caco' | 'risco'

interface Particle {
  readonly shape: Shape
  readonly color: string
  readonly size: number
  readonly spin: number
  readonly life: number
  readonly drag: number
  readonly gravity: number
  /** Ponto que suga a partícula, na carga do pacote. */
  readonly pull?: { readonly x: number; readonly y: number }
  x: number
  y: number
  vx: number
  vy: number
  angle: number
  age: number
}

interface Ring {
  readonly x: number
  readonly y: number
  readonly color: string
  readonly reach: number
  readonly life: number
  age: number
}

interface Rays {
  readonly x: number
  readonly y: number
  readonly color: string
  readonly reach: number
  /** Infinity: ficam girando até alguém apagar. */
  readonly life: number
  age: number
  fading: number | null
}

const TURN = Math.PI * 2
const LIMIT = 420
const FADE = 0.35
const between = (low: number, high: number) => low + Math.random() * (high - low)
const pick = <T>(options: readonly T[]): T | undefined => options[Math.floor(Math.random() * options.length)]
const easeOut = (value: number) => 1 - (1 - value) ** 3

/** Partículas no traço do jogo: cor chapada com contorno de tinta, sem brilho desfocado. */
export class Particles {
  private readonly particles: Particle[] = []
  private rings: Ring[] = []
  private rays: Rays[] = []

  get idle(): boolean {
    return this.particles.length === 0 && this.rings.length === 0 && this.rays.length === 0
  }

  private add(particle: Omit<Particle, 'age' | 'angle'>): void {
    if (this.particles.length < LIMIT) this.particles.push({ ...particle, age: 0, angle: Math.random() * TURN })
  }

  /** Energia sendo puxada para o centro. */
  gather(x: number, y: number, colors: readonly string[], count: number, reach: number): void {
    for (let index = 0; index < count; index += 1) {
      const angle = Math.random() * TURN
      const distance = reach * between(0.7, 1.15)
      this.add({
        shape: Math.random() < 0.6 ? 'risco' : 'caco',
        color: pick(colors) ?? INK,
        size: between(5, 11),
        spin: between(-3, 3),
        life: between(0.35, 0.55),
        drag: 0,
        gravity: 0,
        pull: { x, y },
        x: x + Math.cos(angle) * distance,
        y: y + Math.sin(angle) * distance,
        vx: 0,
        vy: 0,
      })
    }
  }

  burst(x: number, y: number, colors: readonly string[], count: number, force: number): void {
    for (let index = 0; index < count; index += 1) {
      const angle = Math.random() * TURN
      const speed = force * between(0.25, 1)
      this.add({
        shape: pick(['estrela', 'caco', 'caco', 'risco'] as const) ?? 'caco',
        color: pick(colors) ?? INK,
        size: between(6, 15),
        spin: between(-9, 9),
        life: between(0.55, 1.15),
        drag: 2.6,
        gravity: force * 0.7,
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - force * 0.18,
      })
    }
  }

  ring(x: number, y: number, color: string, reach: number, life = 0.55): void {
    this.rings.push({ x, y, color, reach, life, age: 0 })
  }

  shine(x: number, y: number, color: string, reach: number, life = Number.POSITIVE_INFINITY): void {
    this.rays.push({ x, y, color, reach, life, age: 0, fading: null })
  }

  /** Apaga os raios aos poucos. */
  dim(): void {
    for (const rays of this.rays) rays.fading ??= rays.age
  }

  clear(): void {
    this.particles.length = 0
    this.rings = []
    this.rays = []
  }

  step(seconds: number): void {
    for (let index = this.particles.length - 1; index >= 0; index -= 1) {
      const particle = this.particles[index]
      if (!particle) continue
      particle.age += seconds
      if (particle.age >= particle.life) {
        this.particles.splice(index, 1)
        continue
      }
      particle.angle += particle.spin * seconds
      if (particle.pull) {
        const { pull } = particle
        const left = particle.life - particle.age
        const share = Math.min(1, (seconds / Math.max(left, seconds)) * (0.4 + 1.6 * (particle.age / particle.life)))
        particle.x += (pull.x - particle.x) * share
        particle.y += (pull.y - particle.y) * share
        continue
      }
      const slow = Math.exp(-particle.drag * seconds)
      particle.vx *= slow
      particle.vy = particle.vy * slow + particle.gravity * seconds
      particle.x += particle.vx * seconds
      particle.y += particle.vy * seconds
    }
    for (const ring of this.rings) ring.age += seconds
    this.rings = this.rings.filter(({ age, life }) => age < life)
    for (const rays of this.rays) {
      rays.age += seconds
      if (rays.fading === null && rays.age >= rays.life) rays.fading = rays.age
    }
    this.rays = this.rays.filter(({ age, fading }) => fading === null || age - fading < FADE)
  }

  draw(context: CanvasRenderingContext2D): void {
    context.lineJoin = 'round'
    context.lineCap = 'round'
    this.rays.forEach((rays) => drawRays(context, rays))
    this.rings.forEach((ring) => drawRing(context, ring))
    this.particles.forEach((particle) => drawParticle(context, particle))
    context.globalAlpha = 1
  }
}

const WEDGES = 14

function drawRays(context: CanvasRenderingContext2D, { x, y, color, reach, age, fading }: Rays): void {
  const grown = easeOut(Math.min(1, age / 0.3))
  const left = fading === null ? 1 : 1 - (age - fading) / FADE
  context.fillStyle = color
  for (let index = 0; index < WEDGES; index += 1) {
    const angle = (index / WEDGES) * TURN + age * 0.35
    const long = reach * grown * (index % 2 ? 0.72 : 1)
    const wide = index % 2 ? 0.055 : 0.1
    context.globalAlpha = left * (index % 2 ? 0.45 : 0.75)
    context.beginPath()
    context.moveTo(x, y)
    context.lineTo(x + Math.cos(angle - wide) * long, y + Math.sin(angle - wide) * long)
    context.lineTo(x + Math.cos(angle + wide) * long, y + Math.sin(angle + wide) * long)
    context.closePath()
    context.fill()
  }
}

function drawRing(context: CanvasRenderingContext2D, { x, y, color, reach, life, age }: Ring): void {
  const share = age / life
  const radius = reach * easeOut(share)
  const width = Math.max(1, reach * 0.12 * (1 - share))
  context.globalAlpha = 1
  context.beginPath()
  context.arc(x, y, radius, 0, TURN)
  context.strokeStyle = INK
  context.lineWidth = width + 6 * (1 - share)
  context.stroke()
  context.strokeStyle = color
  context.lineWidth = width
  context.stroke()
}

function pathOf(context: CanvasRenderingContext2D, shape: Shape, size: number): void {
  context.beginPath()
  if (shape === 'estrela') {
    for (let index = 0; index < 8; index += 1) {
      const radius = index % 2 ? size * 0.38 : size
      const angle = (index / 8) * TURN
      context.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius)
    }
  } else if (shape === 'caco') {
    context.moveTo(-size * 0.8, size * 0.5)
    context.lineTo(size * 0.1, -size * 0.8)
    context.lineTo(size * 0.8, size * 0.35)
  } else {
    context.rect(-size * 1.3, -size * 0.18, size * 2.6, size * 0.36)
  }
  context.closePath()
}

function drawParticle(context: CanvasRenderingContext2D, { shape, color, size, x, y, vx, vy, angle, age, life, pull }: Particle): void {
  const share = age / life
  const scale = pull ? Math.min(1, share * 4) * (1 - share * 0.5) : 1 - share ** 3
  if (scale <= 0.02) return
  // Riscos apontam para onde vão; o resto gira.
  const turn = shape !== 'risco' ? angle : pull ? Math.atan2(pull.y - y, pull.x - x) : Math.atan2(vy, vx)
  context.save()
  context.translate(x, y)
  context.rotate(turn)
  context.scale(scale, scale)
  pathOf(context, shape, size)
  context.strokeStyle = INK
  context.lineWidth = 4
  context.stroke()
  context.fillStyle = color
  context.fill()
  context.restore()
}
