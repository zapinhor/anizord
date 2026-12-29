'use client'

import type { ReactNode } from 'react'
import { EDITION_IDS, EDITIONS } from '@/data/editions'
import { PILOT_BY_ID } from '@/data/pilots'
import type { SetId } from '@/data/sets'
import type { SlotId } from '@/data/slots'
import type { WeaponId } from '@/data/weapons'
import type { GuideId } from '@/i18n/guide'
import { wholeSet, type SetBySlot } from '@/render/svg'
import { CoinIcon } from './bits'
import { ItemFace } from './item-card'
import { PilotPhoto } from './pilot-photo'
import { KitArt } from './kit-art'
import { MERCHANT_SETS } from './merchant'
import { PartArt, RobotArt, WeaponArt } from './robot-art'
import { StickerArt } from './sticker'
import { WheelArt } from './wheel-art'

const INK = '#181324'
const MIXED: SetBySlot = { cabeca: 'curinga', tronco: 'perfurador', bracoDireito: 'farol', bracoEsquerdo: 'guardiao', pernas: 'relampago' }

/** Desenho simples no traço do jogo: contorno grosso e cor chapada. */
function Sketch({ children, className = 'w-24 min-w-0' }: { children: ReactNode; className?: string }) {
  return (
    <svg viewBox="0 0 120 80" aria-hidden="true" className={className} stroke={INK} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" fill="none">
      {children}
    </svg>
  )
}

const Row = ({ children }: { children: ReactNode }) => <div className="flex w-full items-center justify-center gap-2 text-ink">{children}</div>
const Sign = ({ children }: { children: string }) => <span className="shrink-0 font-display text-4xl whitespace-nowrap">{children}</span>
const Part = ({ set, slot }: { set: SetId; slot: SlotId }) => <PartArt set={set} slot={slot} className="w-20 min-w-0" />
const Weapon = ({ id }: { id: WeaponId }) => <WeaponArt id={id} className="w-20 min-w-0" />
/** Naruto, Sasuke, Kakashi, Luffy, Killua e All Might, pelo id do AniList. */
const FACES = { naruto: 17, sasuke: 13, kakashi: 85, luffy: 40, killua: 27, allMight: 89224 } as const
function Face({ who }: { who: keyof typeof FACES }) {
  const pilot = PILOT_BY_ID.get(FACES[who])
  return pilot ? <PilotPhoto pilot={pilot} className="h-20 w-15 min-w-0 rounded-lg border-3 border-ink" /> : null
}
const Level = ({ value }: { value: number }) => <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-ink font-display text-xl text-gold">{value}</span>
const Fighter = ({ set, flip = false }: { set: SetId; flip?: boolean }) => <RobotArt sets={wholeSet(set)} label="" className={`w-24 min-w-0 ${flip ? '-scale-x-100' : ''}`} />
const Sheet = ({ children }: { children: ReactNode }) => <span className="flex h-24 w-20 shrink-0 items-center justify-center rounded-lg border-3 border-ink bg-white">{children}</span>

const ART: Readonly<Record<GuideId, () => ReactNode>> = {
  robo: () => <RobotArt sets={MIXED} label="" className="w-36" />,
  ciclo: () => (
    <Row>
      <Sketch>
        <circle cx="60" cy="40" r="32" fill="#fff" />
        <path d="M60 40V8a32 32 0 0 1 27.7 48z" fill="#53FFDF" />
        <path d="M60 18v22l14 9M60 8v5M92 40h-5M60 72v-5M28 40h5" />
      </Sketch>
      <CoinIcon className="size-14 shrink-0" />
    </Row>
  ),
  caixa: () => (
    <Sketch className="w-44">
      <path d="M28 34l32-12 32 12v30L60 76 28 64z" fill="#FFC01C" />
      <path d="M60 46l32-12v30L60 76z" fill="#E48A00" />
      <path d="M28 34l32 12 32-12M60 46v30M28 34l-10-10 32-12 10 10M92 34l10-10L70 12 60 22" fill="#FFF0D2" />
      <path d="M60 10V2M44 9l-4-6M76 9l4-6" />
    </Sketch>
  ),
  loja: () => (
    <Row>
      <Face who="luffy" />
      <Face who="killua" />
      <Part set="farol" slot="bracoDireito" />
    </Row>
  ),
  armas: () => (
    <RobotArt
      sets={wholeSet('farol')}
      weapons={{ bracoDireito: { id: 'punhoFoguete', level: 1 }, bracoEsquerdo: { id: 'serra', level: 1 }, cabeca: { id: 'moinho', level: 1 }, pernas: { id: 'turbina', level: 1 } }}
      label=""
      className="w-40"
    />
  ),
  carga: () => (
    <Row>
      <Weapon id="canhaoLaser" />
      <Sign>&gt;</Sign>
      <Weapon id="lanca" />
    </Row>
  ),
  combina: () => (
    <Row>
      <Weapon id="marreta" />
      <Sign>+</Sign>
      <Part set="guardiao" slot="tronco" />
    </Row>
  ),
  golpes: () => (
    <Row>
      <Weapon id="mangual" />
      <Weapon id="morteiro" />
      <Weapon id="rampa" />
    </Row>
  ),
  poder: () => (
    <Row>
      <Face who="allMight" />
      <Sign>+</Sign>
      <Part set="guardiao" slot="bracoEsquerdo" />
    </Row>
  ),
  set: () => <RobotArt sets={wholeSet('espectro')} label="" className="w-36" />,
  energia: () => (
    <Sketch className="w-44">
      <path d="M22 22h68v36H22zM90 32h8v16h-8" fill="#fff" />
      <path d="M28 28h12v24H28zM44 28h12v24H44z" fill="#53FFDF" />
      <path d="M78 26L64 42h9l-3 13 14-16h-9z" fill="#FFC01C" strokeWidth="3" />
    </Sketch>
  ),
  sincronia: () => (
    <Row>
      <Face who="naruto" />
      <Face who="sasuke" />
      <Face who="kakashi" />
    </Row>
  ),
  par: () => (
    <Row>
      <Part set="curinga" slot="cabeca" />
      <Sign>×2 =</Sign>
      <Level value={2} />
    </Row>
  ),
  mistura: () => (
    <Row>
      <Face who="naruto" />
      <Face who="luffy" />
      <Face who="killua" />
      <Sign>?</Sign>
    </Row>
  ),
  coringa: () => (
    <Row>
      <Face who="killua" />
      <Sign>+</Sign>
      <span className="w-16">
        <ItemFace item={{ kind: 'coringa', ref: 'coringa', level: 1 }} />
      </span>
    </Row>
  ),
  especial: () => (
    <Row>
      {EDITION_IDS.map((edition) => (
        <span key={edition} className="w-15">
          <ItemFace item={{ kind: 'peca', ref: 'guardiao:cabeca', level: EDITIONS[edition].level, edition }} />
        </span>
      ))}
    </Row>
  ),
  album: () => (
    <Sketch className="w-44">
      <path d="M44 4h14l8 24H50zM76 4H62l-8 24h16z" fill="#FF5924" />
      <path d="M60 24l22 11v22L60 76 38 57V35z" fill="#53FFDF" />
      <path d="M60 34v32M48 42l12 7 12-7" strokeWidth="3" />
    </Sketch>
  ),
  bicos: () => (
    <Row>
      <Face who="luffy" />
      <Sketch>
        <path d="M24 28h72v42H24z" fill="#E0A066" />
        <path d="M46 28V16h28v12M24 46h72" />
        <path d="M54 42h12v10H54z" fill="#FFC01C" />
      </Sketch>
    </Row>
  ),
  luta: () => (
    <Row>
      <Fighter set="perfurador" />
      <Fighter set="guardiao" flip />
    </Row>
  ),
  campanha: () => (
    <Row>
      <Level value={1} />
      <Level value={2} />
      <Level value={3} />
      <Fighter set="campanario" flip />
    </Row>
  ),
  ranking: () => (
    <Sketch className="w-44">
      <path d="M40 10h40v22a20 20 0 0 1-40 0z" fill="#FFC01C" />
      <path d="M40 16H26v6a14 14 0 0 0 14 14M80 16h14v6a14 14 0 0 1-14 14M60 52v12M42 72h36v-8H42z" />
    </Sketch>
  ),
  serie: () => (
    <Row>
      <Fighter set="guardiao" />
      <Sketch>
        <path d="M22 66h76M26 58l-6-34 22 16 18-28 18 28 22-16-6 34z" fill="#FFC01C" />
      </Sketch>
    </Row>
  ),
  defesa: () => (
    <Row>
      <Fighter set="farol" />
      <Sketch>
        <path d="M60 8l30 10v22c0 16-12 26-30 34-18-8-30-18-30-34V18z" fill="#53FFDF" />
        <path d="M47 40l10 10 18-20" strokeWidth="7" />
      </Sketch>
      <CoinIcon className="size-12 shrink-0" />
    </Row>
  ),
  campeonato: () => (
    <Sketch className="w-44">
      <path d="M10 72V56h24V42h24V28h24V14h28v58z" fill="#FFC01C" />
      <path d="M34 56v16M58 42v30M82 28v44" />
    </Sketch>
  ),
  palpite: () => (
    <Row>
      <Fighter set="relampago" />
      <Sign>?</Sign>
      <Fighter set="perfurador" flip />
    </Row>
  ),
  kits: () => (
    <Row>
      <KitArt kit="ataque" className="w-20 min-w-0" />
      <KitArt kit="casco" className="w-20 min-w-0" />
      <KitArt kit="energia" className="w-20 min-w-0" />
    </Row>
  ),
  prestigio: () => (
    <Row>
      <Fighter set="guardiao" />
      <Sketch>
        <path d="M30 34l30-26 30 26v14L60 22 30 48zM30 58l30-26 30 26v14L60 46 30 72z" fill="#FFC01C" />
      </Sketch>
    </Row>
  ),
  desafio: () => (
    <Row>
      <Fighter set="relampago" />
      <Sketch>
        <path d="M52 50l-10 10a13 13 0 0 1-18-18l14-14a13 13 0 0 1 18 0M68 30l10-10a13 13 0 0 1 18 18L82 52a13 13 0 0 1-18 0M48 52l24-24" strokeWidth="7" />
      </Sketch>
    </Row>
  ),
  troca: () => (
    <Row>
      <Part set="socorro" slot="cabeca" />
      <Sketch>
        <path d="M20 28h62l-14-14M100 54H38l14 14" strokeWidth="8" />
      </Sketch>
      <Part set="farol" slot="cabeca" />
    </Row>
  ),
  leilao: () => (
    <Row>
      <Part set="espectro" slot="tronco" />
      <Sketch>
        <path d="M34 24l22-16 22 30-22 16z" fill="#E0A066" />
        <path d="M66 38l34 24" strokeWidth="9" />
        <path d="M22 72h48" strokeWidth="8" />
      </Sketch>
    </Row>
  ),
  trava: () => (
    <Row>
      <Sheet>
        <PartArt set="guardiao" slot="cabeca" className="w-14" />
      </Sheet>
      <Sketch>
        <path d="M44 36V24a16 16 0 0 1 32 0v12" strokeWidth="7" />
        <path d="M34 36h52v38H34z" fill="#FFC01C" />
        <path d="M60 50v10" strokeWidth="7" />
      </Sketch>
    </Row>
  ),
  desejo: () => (
    <Row>
      <Face who="killua" />
      <Sketch>
        <path d="M60 6l10 22 24 3-18 16 5 24-21-12-21 12 5-24-18-16 24-3z" fill="#FFC01C" />
      </Sketch>
    </Row>
  ),
  posto: () => (
    <Row>
      <Face who="naruto" />
      <Sketch>
        <path d="M14 34h92v14H14z" fill="#fff" />
        <path d="M14 34h62v14H14z" fill="#FF93D2" />
        <path d="M24 18v.5M48 12v.5M72 18v.5" stroke="#F03FAE" strokeWidth="9" />
      </Sketch>
    </Row>
  ),
  roleta: () => <WheelArt className="mt-28 w-64" />,
  sucata: () => (
    <Row>
      <RobotArt sets={MERCHANT_SETS} label="" className="w-28" />
      <CoinIcon className="size-12 shrink-0" />
    </Row>
  ),
  perfil: () => (
    <Row>
      <Face who="allMight" />
      <Sketch>
        <path d="M44 6h14l6 20H50zM78 6H64l-6 20h14z" fill="#FF5924" />
        <circle cx="61" cy="50" r="23" fill="#FFC01C" />
        <path d="M61 38l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#fff" strokeWidth="3" />
      </Sketch>
    </Row>
  ),
  amigos: () => (
    <Row>
      <StickerArt id="boa" className="w-28" />
      <StickerArt id="fechado" className="w-28" />
    </Row>
  ),
  comite: () => (
    <Row>
      <Face who="luffy" />
      <Sketch>
        <path d="M22 40h76v34H22z" fill="#53FFDF" />
        <path d="M46 40h28" strokeWidth="8" />
        <path d="M48 6h24v30H48z" fill="#fff" />
        <path d="M54 20l5 5 9-11" strokeWidth="5" />
      </Sketch>
    </Row>
  ),
}

export function GuideArt({ id }: { id: GuideId }) {
  return <div className="halftone flex h-40 items-center justify-center overflow-hidden px-3">{ART[id]()}</div>
}
