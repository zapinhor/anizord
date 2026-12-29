'use client'

import { useSearchParams } from 'next/navigation'
import { useCallback, useState, type ReactNode } from 'react'
import { lookClass } from '@/data/cosmetics'
import { MEDAL_GROUPS, MEDAL_STATS, MEDAL_TIERS, MEDALS } from '@/data/medals'
import { fromSnapshot } from '@/game/snapshot'
import { RANKING } from '@/i18n/ranking'
import { PROFILE } from '@/i18n/social'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { BlockId, GameState, Profile } from '@/net/types'
import { setsOf } from '@/render/battle/rig'
import { timeAgo } from '@/state/news'
import { act } from '@/state/session'
import { Dialog, ErrorNote, Panel } from './bits'
import { Button, LinkButton } from './button'
import { CosmeticShop } from './cosmetic-shop'
import { ItemFace } from './item-card'
import { Medal } from './medal'
import { BLOCKS, ProfileEditor } from './profile-editor'
import { PrestigeTag } from './prestige-tag'
import { RobotArt } from './robot-art'
import { Screen } from './screen'
import { Skeleton } from './skeleton'
import { useServerNow } from './time'
import { useAction } from './use-action'
import { useRemote } from './use-remote'

function Showcase({ profile }: { profile: Profile }) {
  const { t } = useLang()
  const cover = lookClass(profile.look, 'capa') || 'halftone'
  return (
    <section aria-label={t(PROFILE.vitrine)} className={`rounded-2xl border-3 border-night p-4 sm:p-6 ${cover}`}>
      {profile.showcase.length === 0 ? (
        <p className="mx-auto w-fit rounded-lg bg-ink px-4 py-2 font-bold">{t(PROFILE.emptyShowcase)}</p>
      ) : (
        <ul className="mx-auto grid max-w-4xl grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-6">
          {profile.showcase.map((item, index) => (
            <li key={item.id} className={`transition-transform hover:z-10 hover:scale-110 ${index % 2 ? 'rotate-2' : '-rotate-2'}`}>
              <ItemFace item={{ ...item, busy: null, locked: false }} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Robot({ profile }: { profile: Profile }) {
  const { t } = useLang()
  const build = fromSnapshot(profile.robot)
  if (!build) return null
  return (
    <section aria-label={t(PROFILE.robo)} className="halftone flex flex-col items-center rounded-2xl border-3 border-night p-4 text-ink">
      <h2 className="font-display text-2xl">{profile.robot?.name}</h2>
      <RobotArt sets={setsOf(build.parts)} weapons={build.weapons} label={profile.robot?.name ?? ''} className="w-full max-w-sm" />
    </section>
  )
}

/** Um grupo de medalhas: a melhor que a pessoa tem e quanto falta para a próxima. */
function MedalShelf({ profile }: { profile: Profile }) {
  const { t, lang } = useLang()
  const owned = new Set(profile.medals.map(({ id }) => id))
  const format = (value: number) => value.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en')
  return (
    <Panel title={`${t(PROFILE.medalhas)} (${t(PROFILE.medalCount, { have: owned.size, total: MEDALS.length })})`}>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {MEDAL_STATS.map((stat) => {
          const group = MEDAL_GROUPS[stat]
          const tier = [...MEDAL_TIERS].reverse().find((id) => owned.has(`${stat}-${id}`))
          const value = profile.stats[stat]
          const next = MEDALS.find((medal) => medal.stat === stat && !owned.has(medal.id))
          return (
            <li key={stat} className="flex flex-col gap-1.5 rounded-xl bg-ink p-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg leading-tight font-bold">{t(group.name)}</h3>
                <Medal id={tier ?? 'nenhuma'} />
              </div>
              <p className="text-soft">{next ? t(group.text, { goal: `${format(value)} / ${format(next.goal)}` }) : `${t(PROFILE.complete)}: ${format(value)}`}</p>
              <span aria-hidden="true" className="block h-2 overflow-hidden rounded-full bg-night">
                <span className="block h-full origin-left bg-gold" style={{ transform: `scaleX(${next ? Math.min(1, value / next.goal) : 1})` }} />
              </span>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}

function Numbers({ profile }: { profile: Profile }) {
  const { t, lang } = useLang()
  const format = (value: number) => value.toLocaleString(lang === 'pt' ? 'pt-BR' : 'en')
  const numbers = [
    [PROFILE.position, `${format(profile.position)}º`],
    [PROFILE.trophies, format(profile.trophies)],
    [PROFILE.wins, format(profile.wins)],
    [PROFILE.income, format(profile.income)],
    [PROFILE.cards, format(profile.stats.cartas)],
    [PROFILE.packs, format(profile.packs)],
  ] as const
  return (
    <dl aria-label={t(PROFILE.numeros)} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      {numbers.map(([text, value]) => (
        <div key={text.pt} className="panel flex flex-col-reverse p-3">
          <dt className="text-soft">{t(text)}</dt>
          <dd className="font-display text-3xl leading-tight tabular-nums">{lang === 'en' ? value.replace('º', '') : value}</dd>
        </div>
      ))}
    </dl>
  )
}

const VIEW: Readonly<Record<BlockId, (props: { profile: Profile }) => ReactNode>> = { vitrine: Showcase, robo: Robot, medalhas: MedalShelf, numeros: Numbers }

function ProfileView({ name, game }: { name: string | null; game: GameState }) {
  const { t, lang } = useLang()
  const now = useServerNow()
  const load = useCallback(() => rpc('get_profile', { p_name: name }), [name])
  const { data: profile, error: loadError, reload } = useRemote(load)
  const { run, busy, error } = useAction()
  const [dialog, setDialog] = useState<'editar' | 'enfeites' | null>(null)
  const [note, setNote] = useState<string | null>(null)
  if (!profile) return loadError ? <ErrorNote error={loadError} /> : <Skeleton count={3} className="h-48" grid="grid gap-4" />

  const seen = timeAgo(now - profile.seenAt)
  const since = new Date(profile.since * 1000).toLocaleDateString(lang === 'pt' ? 'pt-BR' : 'en-US', { month: 'long', year: 'numeric' })
  const blocks = [...profile.blocks, ...BLOCKS.filter((id) => !profile.blocks.includes(id))]
  const ask = () =>
    void run(async () => {
      await act(() => rpc('ask_friend', { p_name: profile.name }))
      setNote(t(PROFILE.asked, { name: profile.name }))
    })
  return (
    <div className="flex flex-col gap-4">
      <header className={`panel flex flex-col gap-3 p-4 sm:p-6 ${lookClass(profile.look, 'moldura')}`}>
        <h2 className="flex flex-wrap items-center gap-3 font-display text-4xl leading-tight sm:text-5xl">
          <span className={lookClass(profile.look, 'nome')}>{profile.name}</span>
          <PrestigeTag level={profile.stats.prestigio} className="font-sans" />
        </h2>
        <p className={`text-lg wrap-anywhere ${profile.bio ? '' : 'text-soft'}`}>{profile.bio || t(PROFILE.noBio)}</p>
        <p className="text-soft">
          {t(PROFILE.since, { date: since })}
          {!profile.mine && `. ${t(PROFILE.seen, { ago: t(seen.text, { count: seen.count }) })}`}
        </p>
        <div className="flex flex-wrap gap-3">
          {profile.mine ? (
            <>
              <Button tone="energy" onClick={() => setDialog('editar')}>
                {t(PROFILE.edit)}
              </Button>
              <Button tone="gold" onClick={() => setDialog('enfeites')}>
                {t(PROFILE.cosmetics)}
              </Button>
            </>
          ) : (
            <>
              <LinkButton href={`/trocas/?com=${encodeURIComponent(profile.name)}`} tone="gold">
                {t(RANKING.trade)}
              </LinkButton>
              <Button tone="energy" disabled={busy || note !== null} onClick={ask}>
                {t(PROFILE.addFriend)}
              </Button>
            </>
          )}
        </div>
        {note && (
          <p role="status" className="font-bold text-energy">
            {note}
          </p>
        )}
        <ErrorNote error={error ?? loadError} />
      </header>
      {blocks.map((id) => {
        const Block = VIEW[id]
        return <Block key={id} profile={profile} />
      })}
      {dialog === 'editar' && (
        <Dialog title={t(PROFILE.edit)} onClose={() => setDialog(null)}>
          <ProfileEditor
            profile={profile}
            items={game.items}
            onSaved={() => {
              setDialog(null)
              setNote(t(PROFILE.saved))
              void reload()
            }}
          />
        </Dialog>
      )}
      {dialog === 'enfeites' && (
        <Dialog title={t(PROFILE.cosmetics)} onClose={() => setDialog(null)}>
          <CosmeticShop profile={profile} coins={game.player.coins} onChange={reload} />
        </Dialog>
      )}
    </div>
  )
}

export function ProfileScreen() {
  const { t } = useLang()
  const name = useSearchParams().get('nome')
  return (
    <Screen title={t(PROFILE.title)} account>
      {({ game }) => <ProfileView key={name} name={name} game={game} />}
    </Screen>
  )
}
