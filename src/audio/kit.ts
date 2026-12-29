/** Peças básicas de som. Tudo é gerado na hora: o jogo não tem arquivo de áudio. */
export interface Tone {
  /** Segundos depois do início do efeito. */
  readonly at?: number
  readonly freq: number
  /** Para onde a nota escorrega até o fim. */
  readonly to?: number
  readonly length: number
  readonly gain: number
  readonly type?: OscillatorType
  /** Tempo de subida. Curto soa batido, longo soa soprado. */
  readonly attack?: number
}

export interface Hiss {
  readonly at?: number
  readonly length: number
  readonly gain: number
  readonly filter: BiquadFilterType
  readonly freq: number
  readonly to?: number
  readonly q?: number
  readonly attack?: number
}

const SILENCE = 0.0001
const NOISE_SECONDS = 2
const noises = new WeakMap<BaseAudioContext, AudioBuffer>()

function noiseOf(context: BaseAudioContext): AudioBuffer {
  let buffer = noises.get(context)
  if (!buffer) {
    buffer = context.createBuffer(1, context.sampleRate * NOISE_SECONDS, context.sampleRate)
    const data = buffer.getChannelData(0)
    for (let index = 0; index < data.length; index += 1) data[index] = Math.random() * 2 - 1
    noises.set(context, buffer)
  }
  return buffer
}

export class Kit {
  private readonly start: number

  constructor(
    readonly context: BaseAudioContext,
    readonly out: AudioNode,
  ) {
    this.start = context.currentTime
  }

  private envelope(at: number, length: number, gain: number, attack: number): GainNode {
    const node = this.context.createGain()
    const begin = this.start + at
    node.gain.setValueAtTime(SILENCE, begin)
    node.gain.exponentialRampToValueAtTime(gain, begin + Math.min(attack, length * 0.9))
    node.gain.exponentialRampToValueAtTime(SILENCE, begin + length)
    node.connect(this.out)
    return node
  }

  tone({ at = 0, freq, to, length, gain, type = 'triangle', attack = 0.004 }: Tone): void {
    const begin = this.start + at
    const source = this.context.createOscillator()
    source.type = type
    source.frequency.setValueAtTime(freq, begin)
    if (to) source.frequency.exponentialRampToValueAtTime(to, begin + length)
    source.connect(this.envelope(at, length, gain, attack))
    source.start(begin)
    source.stop(begin + length)
  }

  hiss({ at = 0, length, gain, filter, freq, to, q = 0.8, attack = 0.004 }: Hiss): void {
    const begin = this.start + at
    const source = this.context.createBufferSource()
    source.buffer = noiseOf(this.context)
    source.loop = true
    const pass = this.context.createBiquadFilter()
    pass.type = filter
    pass.Q.value = q
    pass.frequency.setValueAtTime(freq, begin)
    if (to) pass.frequency.exponentialRampToValueAtTime(to, begin + length)
    source.connect(pass)
    pass.connect(this.envelope(at, length, gain, attack))
    source.start(begin, Math.random())
    source.stop(begin + length)
  }

  /** Motor que acelera: nota grave subindo, com tremor cada vez mais rápido, e para de repente. */
  engine(length: number, gain: number): void {
    const { context, start } = this
    const end = start + length
    const level = context.createGain()
    level.gain.setValueAtTime(SILENCE, start)
    level.gain.exponentialRampToValueAtTime(gain, end - 0.02)
    level.gain.linearRampToValueAtTime(0, end)
    const pass = context.createBiquadFilter()
    pass.type = 'lowpass'
    pass.frequency.setValueAtTime(260, start)
    pass.frequency.exponentialRampToValueAtTime(2600, end)
    const tremor = context.createGain()
    tremor.gain.value = 0.6
    const beat = context.createOscillator()
    beat.frequency.setValueAtTime(5, start)
    beat.frequency.exponentialRampToValueAtTime(24, end)
    const depth = context.createGain()
    depth.gain.value = 0.4
    beat.connect(depth)
    depth.connect(tremor.gain)
    for (const detune of [-9, 9]) {
      const source = context.createOscillator()
      source.type = 'sawtooth'
      source.detune.value = detune
      source.frequency.setValueAtTime(73, start)
      source.frequency.exponentialRampToValueAtTime(294, end)
      source.connect(pass)
      source.start(start)
      source.stop(end)
    }
    pass.connect(tremor)
    tremor.connect(level)
    level.connect(this.out)
    beat.start(start)
    beat.stop(end)
  }
}
