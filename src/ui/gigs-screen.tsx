'use client'

import { useState } from 'react'
import { play } from '@/audio/engine'
import { coins as coinSound } from '@/audio/sounds'
import { CLASSES, type ClassId } from '@/data/classes'
import { RULES } from '@/data/economy'
import { JOB_BY_ID, jobCoins, JOBS, type Job } from '@/data/jobs'
import { GIGS } from '@/i18n/systems'
import { NAV } from '@/i18n/ui'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { GameState, Gig, Item } from '@/net/types'
import { isFree, knownOf, stacksOf } from '@/state/items'
import { act } from '@/state/session'
import { CoinIcon, Dialog, ErrorNote } from './bits'
import { Button } from './button'
import { ClassIcon } from './class-icon'
import { ConfirmButton } from './confirm-button'
import { ITEM_GRID, ItemCard } from './item-card'
import { openingOf, type Opening } from './opening'
import { OpeningScene } from './opening-scene'
import { cycleBoxLook } from './pack-art'
import { PilotPhoto } from './pilot-photo'
import { Screen } from './screen'
import { duration, useServerNow } from './time'
import { useAction } from './use-action'

function Pay({ job, level = 1 }: { job: Job; level?: number }) {
  const { t } = useLang()
  const coins = jobCoins(job, level)
  return (
    <p className="flex flex-wrap items-center gap-x-4 font-bold text-gold">
      {coins > 0 && (
        <span className="inline-flex items-center gap-1.5">
          <CoinIcon /> {t(GIGS.pays, { count: coins })}
        </span>
      )}
      {job.prize && <span>{t(job.prize === 'piloto' ? GIGS.prizePilot : GIGS.prizePart)}</span>}
    </p>
  )
}

function Seats({ job }: { job: Job }) {
  const { t } = useLang()
  return (
    <ul className="flex flex-wrap gap-2">
      {job.slots.map((power, index) => (
        <li key={index} className="flex items-center gap-2 rounded-lg bg-night px-2 py-1 font-semibold">
          {power ? <ClassIcon id={power} className="size-5 text-energy" /> : <span aria-hidden="true" className="flex size-5 items-center justify-center rounded border-2 border-dashed border-soft" />}
          {t(power ? CLASSES[power].label : GIGS.anyone)}
        </li>
      ))}
    </ul>
  )
}

const fits = (item: Item, power: ClassId | null) => {
  const known = knownOf(item)
  return known?.kind === 'piloto' && (power === null || known.pilot.classId === power)
}

/** Escolhe um piloto para cada vaga, uma por vez. */
function CrewDialog({ job, items, onClose, onStarted }: { job: Job; items: readonly Item[]; onClose: () => void; onStarted: () => void }) {
  const { t } = useLang()
  const { run, busy, error } = useAction()
  const [crew, setCrew] = useState<readonly (Item | null)[]>(job.slots.map(() => null))
  const [seat, setSeat] = useState(0)
  const free = items.filter((item) => item.kind === 'piloto' && isFree(item) && !crew.some((member, index) => member?.ref === item.ref && index !== seat))
  const options = stacksOf(free.filter((item) => fits(item, job.slots[seat] ?? null)))
  const ready = crew.flatMap((member) => member ?? [])
  const pick = (item: Item) => {
    const next = crew.map((member, index) => (index === seat ? (member?.id === item.id ? null : item) : member))
    setCrew(next)
    const empty = next.indexOf(null)
    if (empty >= 0) setSeat(empty)
  }
  const start = () =>
    void run(async () => {
      await act(() => rpc('start_gig', { p_job: job.id, p_items: ready.map(({ id }) => id) }))
      onStarted()
    })
  return (
    <Dialog title={t(job.name)} onClose={onClose}>
      <div className="flex flex-col gap-4">
        <ul className="flex flex-col gap-2">
          {job.slots.map((power, index) => {
            const member = crew[index]
            const known = member ? knownOf(member) : null
            return (
              <li key={index}>
                <button
                  type="button"
                  aria-pressed={index === seat}
                  onClick={() => setSeat(index)}
                  className={`flex min-h-12 w-full cursor-pointer flex-wrap items-center justify-between gap-x-3 rounded-xl border-3 bg-ink px-3 py-1 text-left font-semibold ${index === seat ? 'border-energy' : 'border-night'}`}
                >
                  <span className="text-soft">{t(GIGS.slot, { number: index + 1, power: t(power ? CLASSES[power].label : GIGS.anyone) })}</span>
                  <span className="flex items-center gap-2 font-bold">
                    {known?.kind === 'piloto' && <PilotPhoto pilot={known.pilot} className="size-10 rounded-lg" />}
                    {known?.kind === 'piloto' ? known.pilot.name : t(GIGS.empty)}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        {options.length === 0 ? (
          <p className="py-4 text-soft">{t(GIGS.noCrew)}</p>
        ) : (
          <ul className={ITEM_GRID}>
            {options.map((stack) => (
              <li key={stack.key}>
                <ItemCard item={stack.top} count={stack.items.length} selected={stack.items.some(({ id }) => id === crew[seat]?.id)} onClick={() => pick(stack.items.find(({ id }) => id === crew[seat]?.id) ?? stack.top)} />
              </li>
            ))}
          </ul>
        )}
        <ErrorNote error={error} />
        <div className="flex flex-wrap items-center gap-4">
          <Button tone="gold" disabled={busy || ready.length < job.slots.length} onClick={start}>
            {t(GIGS.start)}
          </Button>
          <Pay job={job} level={ready.length > 0 ? Math.min(...ready.map(({ level }) => level)) : 1} />
        </div>
        <p className="text-soft">{t(GIGS.levelNote)}</p>
      </div>
    </Dialog>
  )
}

function Running({ gig, busy, onFinish, onCancel }: { gig: Gig; busy: boolean; onFinish: () => void; onCancel: () => void }) {
  const { t } = useLang()
  const left = gig.endsAt - useServerNow()
  const job = JOB_BY_ID.get(gig.job)
  if (!job) return null
  return (
    <li className="panel flex flex-col gap-3 p-4">
      <h3 className="font-display text-2xl leading-tight">{t(job.name)}</h3>
      <Pay job={job} level={gig.level} />
      <p className={left > 0 ? 'tabular-nums' : 'font-bold text-energy'}>{left > 0 ? t(GIGS.endsIn, { time: duration(left) }) : t(GIGS.ready)}</p>
      {left > 0 ? (
        <ConfirmButton tone="plain" label={t(GIGS.callBack)} sure={t(GIGS.callSure)} disabled={busy} onConfirm={onCancel} />
      ) : (
        <Button tone="energy" disabled={busy} onClick={onFinish}>
          {t(GIGS.collect)}
        </Button>
      )}
    </li>
  )
}

function Gigs({ game }: { game: GameState }) {
  const { t } = useLang()
  const { run, busy, error } = useAction()
  const [picking, setPicking] = useState<Job | null>(null)
  const [note, setNote] = useState<string | null>(null)
  const [opening, setOpening] = useState<Opening | null>(null)
  const full = game.gigs.length >= RULES.maxGigs
  const finish = (gig: Gig) =>
    void run(async () => {
      setNote(null)
      const { coins, items } = await act(() => rpc('finish_gig', { p_gig: gig.id }))
      if (coins > 0) {
        setNote(t(GIGS.paid, { count: coins }))
        play(coinSound)
      }
      if (items.length > 0) setOpening(openingOf(items, game.items))
    })
  const cancel = (gig: Gig) =>
    void run(async () => {
      setNote(null)
      await act(() => rpc('cancel_gig', { p_gig: gig.id }))
    })
  return (
    <div className="flex flex-col gap-4">
      <p>
        {t(GIGS.intro)} <span className="text-soft">{t(GIGS.limit, { count: RULES.maxGigs })}</span>
      </p>
      {note && (
        <p role="status" className="text-lg font-bold text-energy">
          {note}
        </p>
      )}
      <ErrorNote error={error} />
      {game.gigs.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-3xl">{t(GIGS.running)}</h2>
          <ul className="grid gap-4 md:grid-cols-2">
            {game.gigs.map((gig) => (
              <Running key={gig.id} gig={gig} busy={busy} onFinish={() => finish(gig)} onCancel={() => cancel(gig)} />
            ))}
          </ul>
        </section>
      )}
      <h2 className="font-display text-3xl">{t(GIGS.board)}</h2>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {JOBS.filter(({ id }) => !game.gigs.some(({ job }) => job === id)).map((job) => (
          <li key={job.id} className="panel flex flex-col gap-3 p-4">
            <h3 className="font-display text-2xl leading-tight">{t(job.name)}</h3>
            <p className="text-soft">{t(job.text)}</p>
            <Seats job={job} />
            <p>{t(GIGS.cycles, { count: job.cycles, time: duration(job.cycles * RULES.cycleSeconds) })}</p>
            <Pay job={job} />
            <Button tone="flame" disabled={busy || full} onClick={() => setPicking(job)} className="mt-auto">
              {t(GIGS.choose)}
            </Button>
          </li>
        ))}
      </ul>
      {picking && (
        <CrewDialog
          job={picking}
          items={game.items}
          onClose={() => setPicking(null)}
          onStarted={() => {
            setPicking(null)
            setNote(t(GIGS.started))
            window.scrollTo({ top: 0 })
          }}
        />
      )}
      {opening && <OpeningScene title={t(GIGS.ready)} wrapped={{ packs: [{ look: cycleBoxLook(NAV.gigs), items: opening.items }] }} opening={opening} onClose={() => setOpening(null)} />}
    </div>
  )
}

export function GigsScreen() {
  const { t } = useLang()
  return (
    <Screen title={t(NAV.gigs)} account>
      {({ game }) => <Gigs game={game} />}
    </Screen>
  )
}
