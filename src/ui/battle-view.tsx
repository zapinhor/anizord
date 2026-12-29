'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { cuesOf, type Cue } from '@/audio/battle'
import { play } from '@/audio/engine'
import { BATTLE } from '@/data/balance'
import type { BattleEvent } from '@/game/battle/events'
import { FIGHT } from '@/i18n/battle'
import { useLang } from '@/i18n/use-lang'
import { BattleScene, INTRO_TICKS, OUTRO_TICKS } from '@/render/battle/scene'
import { buildTimeline, hudAt, lastAt, type SideHud, type Timeline } from '@/render/battle/timeline'
import { setFightPreferences, SPEEDS, useFightPreferences } from '@/state/preferences'
import { Caption, SidePanel } from './battle-hud'
import { Button } from './button'

/** A luta passa um pouco mais devagar que o relógio dela, para dar tempo de ver cada golpe. */
const PACE = 0.8
/** Pausa curta em golpes fortes, em milissegundos. */
const HIT_STOP = 70
const HEAVY = 0.07
/** Menor espaço entre dois sons da mesma família, em milissegundos. */
const SOUND_GAP = 85

interface HudState {
  readonly a: SideHud
  readonly b: SideHud
  readonly seconds: number
  readonly intro: boolean
}

function hudStateAt({ sides, end }: Timeline, tick: number): HudState {
  const clock = Math.max(0, Math.min(tick, end.tick))
  return { a: hudAt(sides.a, clock), b: hudAt(sides.b, clock), seconds: Math.floor(clock / BATTLE.ticksPerSecond), intro: tick < 0 }
}

const isHeavy = ({ sides }: Timeline, from: number, to: number) =>
  [sides.a, sides.b].some(({ hurts }) => {
    const hurt = lastAt(hurts, to, ([tick]) => tick)
    return hurt !== undefined && hurt[0] > from && hurt[1] >= HEAVY
  })

/** Passa a luta na tela a partir dos eventos já calculados. Chama `onEnd` uma vez, no fim. */
export function BattleView({ events, onEnd }: { events: readonly BattleEvent[]; onEnd: () => void }) {
  const { t, lang } = useLang()
  const { speed, calm } = useFightPreferences()
  const timeline = useMemo(() => buildTimeline(events), [events])
  const [hud, setHud] = useState(() => hudStateAt(timeline, -INTRO_TICKS))
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const live = useRef({ speed, calm, t, onEnd })
  useEffect(() => {
    live.current = { speed, calm, t, onEnd }
  }, [speed, calm, t, onEnd, lang])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const scene = new BattleScene(canvas, timeline)
    const fit = () => scene.resize(canvas.clientWidth, canvas.clientHeight, window.devicePixelRatio)
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(canvas)

    let tick = -INTRO_TICKS
    let before = performance.now()
    let hold = 0
    let shown = ''
    let frame = 0
    const cues = cuesOf(timeline)
    let cue = 0
    const heard = new Map<string, number>()
    const listen = (now: number) => {
      for (let next: Cue | undefined = cues[cue]; next && next.tick <= tick; next = cues[(cue += 1)]) {
        if (now - (heard.get(next.family) ?? 0) < SOUND_GAP) continue
        heard.set(next.family, now)
        play(next.sound)
      }
    }
    const step = (now: number) => {
      // Aba escondida ou travada: retoma de onde parou, sem salto.
      const elapsed = Math.min(100, now - before)
      before = now
      const from = tick
      if (hold > 0) hold -= elapsed
      else tick += (elapsed / 1000) * BATTLE.ticksPerSecond * PACE * live.current.speed
      if (!live.current.calm && isHeavy(timeline, from, tick)) hold = HIT_STOP / live.current.speed
      scene.draw(tick, { calm: live.current.calm, translate: live.current.t })
      listen(now)
      const next = hudStateAt(timeline, tick)
      const key = JSON.stringify(next)
      if (key !== shown) {
        shown = key
        setHud(next)
      }
      if (tick >= timeline.end.tick + OUTRO_TICKS) live.current.onEnd()
      else frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [timeline])

  const { a, b } = timeline.start.robots
  const fusion = hud.a.fusing ? hud.a : hud.b.fusing ? hud.b : null
  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-2xl border-3 border-night bg-panel">
        <div className="flex items-start gap-3 p-3">
          <SidePanel side="a" name={a.name} maxHp={a.maxHp} attack={a.attack} hud={hud.a} />
          <p role="timer" aria-label={t(FIGHT.time)} className="w-12 shrink-0 rounded-lg bg-night py-1 text-center font-display text-3xl leading-none tabular-nums">
            {hud.seconds}
          </p>
          <SidePanel side="b" name={b.name} maxHp={b.maxHp} attack={b.attack} hud={hud.b} />
        </div>
        <div className="relative">
          <canvas ref={canvasRef} role="img" aria-label={t(FIGHT.scene, { a: a.name, b: b.name })} className="block aspect-[10/9] max-h-[58dvh] w-full bg-cream font-display sm:aspect-[2/1]" />
          <div className="pointer-events-none absolute inset-x-2 top-2 flex gap-2">
            <Caption side="a" hud={hud.a} />
            <Caption side="b" hud={hud.b} />
          </div>
          {(hud.intro || fusion) && (
            <div className="pointer-events-none absolute inset-x-0 top-[38%] flex justify-center">
              <p className="w-full -rotate-2 animate-pop border-y-4 border-night bg-flame px-4 py-2 text-center font-display text-3xl leading-tight text-ink sm:text-5xl">
                {fusion?.move ? (
                  <>
                    <span className="block text-xl sm:text-2xl">{t(FIGHT.fusionCall)}</span>
                    {t(fusion.move)}
                  </>
                ) : (
                  t(FIGHT.go)
                )}
              </p>
            </div>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {SPEEDS.map((option) => (
          <Button key={option} tone={speed === option ? 'energy' : 'plain'} aria-pressed={speed === option} aria-label={t(FIGHT.speed, { speed: option })} onClick={() => setFightPreferences({ speed: option })}>
            {option}x
          </Button>
        ))}
        <Button tone="plain" aria-pressed={calm} className={calm ? 'text-energy' : ''} onClick={() => setFightPreferences({ calm: !calm })}>
          {t(FIGHT.effects)}
        </Button>
        <Button tone="cream" className="ml-auto" onClick={onEnd}>
          {t(FIGHT.skip)}
        </Button>
      </div>
    </div>
  )
}
