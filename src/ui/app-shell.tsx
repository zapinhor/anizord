'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useMemo, useState, type ReactNode } from 'react'
import { GAME_NAME } from '@/config'
import type { GameText } from '@/data/text'
import { ACCOUNT } from '@/i18n/account'
import { CUP_TEXT, GUESS_TEXT } from '@/i18n/arena'
import { LanguageSwitch } from '@/i18n/language-switch'
import { FUSION, SHOP as SHOP_TEXT } from '@/i18n/collection'
import { POST } from '@/i18n/places'
import { COMMITTEE } from '@/i18n/committee'
import { TRADES } from '@/i18n/market'
import { NOTICES } from '@/i18n/social'
import { NAV, UI } from '@/i18n/ui'
import { KIT_TEXT, PRESTIGE } from '@/i18n/upgrades'
import { useLang } from '@/i18n/use-lang'
import { fusionCount } from '@/state/fusion'
import { useLoading } from '@/state/loading'
import { isFull } from '@/state/posts'
import { useOpenTrades, usePulse } from '@/state/pulse'
import { logout, useSession } from '@/state/session'
import { stockTotal } from '@/state/stock'
import { Badge, Dialog } from './bits'
import { NavIcon, type IconId } from './icons'
import { SoundSwitch, useClickSound } from './sound-switch'

interface Entry {
  readonly href: string
  readonly label: GameText
  readonly icon: IconId
}

const HOME: Entry = { href: '/', label: NAV.home, icon: 'casa' }
const WORKSHOP: Entry = { href: '/oficina/', label: NAV.workshop, icon: 'chave' }
const SHOP: Entry = { href: '/loja/', label: NAV.shop, icon: 'caixa' }
const FIGHT: Entry = { href: '/lutar/', label: NAV.fight, icon: 'punho' }

const GROUPS: readonly { readonly label: GameText; readonly entries: readonly Entry[] }[] = [
  {
    label: NAV.collectionGroup,
    entries: [HOME, WORKSHOP, { href: '/colecao/', label: NAV.collection, icon: 'cartas' }, SHOP, { href: '/sucataria/', label: NAV.bazaar, icon: 'sucata' }, { href: '/fundir/', label: NAV.fuse, icon: 'fusao' }, { href: '/kits/', label: NAV.kits, icon: 'ferramentas' }],
  },
  { label: NAV.playGroup, entries: [FIGHT, { href: '/campeonato/', label: NAV.cup, icon: 'coroa' }, { href: '/palpites/', label: NAV.guesses, icon: 'alvo' }, { href: '/prestigio/', label: NAV.prestige, icon: 'prestigio' }, { href: '/bicos/', label: NAV.gigs, icon: 'maleta' }, { href: '/postos/', label: NAV.posts, icon: 'posto' }, { href: '/ranking/', label: NAV.ranking, icon: 'taca' }] },
  {
    label: NAV.communityGroup,
    entries: [
      { href: '/trocas/', label: NAV.trades, icon: 'troca' },
      { href: '/leiloes/', label: NAV.auctions, icon: 'martelo' },
      { href: '/amigos/', label: NAV.friends, icon: 'amigos' },
      { href: '/comite/', label: NAV.committee, icon: 'voto' },
    ],
  },
  { label: NAV.otherGroup, entries: [{ href: '/como-jogar/', label: NAV.guide, icon: 'ajuda' }, { href: '/atualizacoes/', label: NAV.updates, icon: 'sino' }, { href: '/sobre/', label: NAV.about, icon: 'info' }] },
]
const BOTTOM = [HOME, WORKSHOP, FIGHT, SHOP]

const same = (pathname: string, href: string) => pathname.replace(/\/$/, '') === href.replace(/\/$/, '')

/** Avisos do menu: pacotes fechados, fusões e postos prontos, votações e conversas. Sem conta não há nenhum. */
function useWaiting() {
  const { phase, game } = useSession()
  const items = phase === 'conta' ? game?.items : undefined
  const fusions = useMemo(() => (items ? fusionCount(items) : 0), [items])
  const mine = phase === 'conta' ? game : null
  const trades = useOpenTrades()
  return { trades: mine ? trades : 0, fusions, packs: mine ? stockTotal(mine.packs) : 0, social: mine?.social ?? 0, posts: mine?.posts.filter(isFull).length ?? 0, votes: mine?.committee ?? 0, runs: mine?.cupRunsLeft ?? 0, guesses: mine?.guessesLeft ?? 0, kits: Object.values(mine?.kits ?? {}).reduce((sum, count) => sum + count, 0), points: mine?.prestige.points ?? 0 }
}

function MenuGroups({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useLang()
  const pathname = usePathname()
  const { fusions, packs, social, posts, votes, trades, runs, guesses, kits, points } = useWaiting()
  return GROUPS.map(({ label, entries }) => (
    <div key={label.pt}>
      <p className="px-3 text-sm font-semibold text-soft">{t(label)}</p>
      <ul>
        {entries.map((entry) => {
          const active = same(pathname, entry.href)
          return (
            <li key={entry.href}>
              <Link
                href={entry.href}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-lg font-bold ${active ? 'bg-flame text-ink' : 'text-cream hover:bg-panel'}`}
              >
                <NavIcon id={entry.icon} />
                {t(entry.label)}
                {entry.href === '/fundir/' && <Badge count={fusions} text={FUSION.waiting} className="ml-auto" />}
                {entry.href === SHOP.href && <Badge count={packs} text={SHOP_TEXT.waiting} className="ml-auto" />}
                {entry.href === '/campeonato/' && <Badge count={runs} text={CUP_TEXT.waiting} className="ml-auto" />}
                {entry.href === '/palpites/' && <Badge count={guesses} text={GUESS_TEXT.waiting} className="ml-auto" />}
                {entry.href === '/kits/' && <Badge count={kits} text={KIT_TEXT.waiting} className="ml-auto" />}
                {entry.href === '/prestigio/' && <Badge count={points} text={PRESTIGE.waiting} className="ml-auto" />}
                {entry.href === '/postos/' && <Badge count={posts} text={POST.waiting} className="ml-auto" />}
                {entry.href === '/comite/' && <Badge count={votes} text={COMMITTEE.waiting} className="ml-auto" />}
                {entry.href === '/trocas/' && <Badge count={trades} text={TRADES.waiting} className="ml-auto" />}
                {entry.href === '/amigos/' && <Badge count={social} text={NOTICES.socialWaiting} className="ml-auto" />}
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  ))
}

function AccountBox({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useLang()
  const { phase, game } = useSession()
  const inside = phase === 'conta' || phase === 'sem-nome'
  return (
    <div className="flex flex-col gap-2 border-t-2 border-panel pt-3">
      {phase === 'conta' && (
        <Link href="/perfil/" onClick={onNavigate} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-lg font-bold text-cream hover:bg-panel">
          <NavIcon id="pessoa" />
          <span className="line-clamp-1">{game?.player.name}</span>
        </Link>
      )}
      {phase === 'convidado' && (
        <p className="truncate px-3 font-bold">{t(ACCOUNT.guestBadge)}</p>
      )}
      {inside ? (
        <button
          type="button"
          onClick={() => {
            onNavigate?.()
            void logout().catch(() => undefined)
          }}
          className="flex min-h-11 cursor-pointer items-center rounded-xl px-3 text-left font-bold text-cream hover:bg-panel"
        >
          {t(NAV.logout)}
        </button>
      ) : (
        <Link href="/entrar/" onClick={onNavigate} className="flex min-h-11 items-center rounded-xl px-3 font-bold text-gold hover:bg-panel">
          {t(NAV.login)}
        </Link>
      )}
      <SoundSwitch />
      <LanguageSwitch />
    </div>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useLang()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const { fusions, packs, social, posts, votes, trades } = useWaiting()
  const loading = useLoading()
  usePulse()
  useClickSound()
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      {loading && <span aria-hidden="true" className="loading-bar fixed inset-x-0 top-0 z-50 h-1 bg-energy" />}
      <a href="#conteudo" className="absolute -top-20 left-2 z-50 rounded-lg bg-gold px-4 py-3 font-bold text-ink focus:top-2">
        {t(UI.skipToContent)}
      </a>
      <div className="hidden bg-night lg:block">
        <nav aria-label={t(UI.mainMenu)} className="sticky top-0 flex h-dvh flex-col gap-3 [&_a]:min-h-9 [&_button]:min-h-9 overflow-y-auto p-3 [scrollbar-color:var(--color-line)_transparent] [scrollbar-width:thin]">
          <Link href="/" className="px-3 pt-2 font-display text-3xl">
            {GAME_NAME}
          </Link>
          <MenuGroups />
          <div className="mt-auto">
            <AccountBox />
          </div>
        </nav>
      </div>
      <main id="conteudo" className="mx-auto w-full max-w-6xl px-3 pt-3 pb-24 sm:px-5 lg:px-7 lg:pt-6 lg:pb-10">
        {children}
      </main>
      <nav
        aria-label={t(UI.mainMenu)}
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t-3 border-night bg-night pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {BOTTOM.map((entry) => {
          const active = same(pathname, entry.href)
          return (
            <Link
              key={entry.href}
              href={entry.href}
              aria-current={active ? 'page' : undefined}
              className={`relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-sm font-bold ${active ? 'text-gold' : 'text-soft'}`}
            >
              <NavIcon id={entry.icon} />
              {t(entry.label)}
              {entry.href === SHOP.href && <Badge count={packs} text={SHOP_TEXT.waiting} className="absolute top-1 left-1/2 ml-1.5" />}
            </Link>
          )
        })}
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
          className="relative flex min-h-16 cursor-pointer flex-col items-center justify-center gap-0.5 text-sm font-bold text-soft"
        >
          <NavIcon id="menu" />
          {t(UI.menu)}
          <Badge count={fusions + social + posts + votes + trades} text={NOTICES.menuWaiting} className="absolute top-1 left-1/2 ml-1.5" />
        </button>
      </nav>
      {open && (
        <Dialog title={GAME_NAME} drawer onClose={close}>
          <div className="flex flex-col gap-4">
            <MenuGroups onNavigate={close} />
            <AccountBox onNavigate={close} />
          </div>
        </Dialog>
      )}
    </div>
  )
}
