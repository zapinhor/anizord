'use client'

import { useId, useMemo, useState } from 'react'
import { RULES } from '@/data/economy'
import { PROFILE } from '@/i18n/social'
import { useLang } from '@/i18n/use-lang'
import { rpc } from '@/net/rpc'
import type { BlockId, Item, Profile } from '@/net/types'
import { stacksOf } from '@/state/items'
import { act } from '@/state/session'
import { ErrorNote } from './bits'
import { Button } from './button'
import { ITEM_GRID, ItemCard } from './item-card'
import { useAction } from './use-action'

export const BLOCKS: readonly BlockId[] = ['vitrine', 'robo', 'medalhas', 'numeros']
const BIO_LENGTH = 160

/** Tira o bloco do lugar e põe na posição pedida. */
export function moveBlock(blocks: readonly BlockId[], id: BlockId, to: number): BlockId[] {
  const rest = blocks.filter((block) => block !== id)
  const place = Math.min(rest.length, Math.max(0, to))
  return [...rest.slice(0, place), id, ...rest.slice(place)]
}

function BlockOrder({ blocks, onChange }: { blocks: readonly BlockId[]; onChange: (blocks: readonly BlockId[]) => void }) {
  const { t } = useLang()
  const [dragged, setDragged] = useState<BlockId | null>(null)
  return (
    <ol className="flex flex-col gap-2">
      {blocks.map((id, index) => (
        <li
          key={id}
          draggable
          onDragStart={() => setDragged(id)}
          onDragEnd={() => setDragged(null)}
          onDragOver={(event) => {
            event.preventDefault()
            if (dragged && dragged !== id) onChange(moveBlock(blocks, dragged, index))
          }}
          className={`flex cursor-grab items-center gap-2 rounded-xl border-3 bg-ink py-1 pr-1 pl-3 font-bold ${dragged === id ? 'border-energy' : 'border-night'}`}
        >
          <span className="flex-1">{t(PROFILE[id])}</span>
          {([-1, 1] as const).map((step) => (
            <button
              key={step}
              type="button"
              aria-label={t(step < 0 ? PROFILE.up : PROFILE.down, { name: t(PROFILE[id]) })}
              disabled={step < 0 ? index === 0 : index === blocks.length - 1}
              onClick={() => onChange(moveBlock(blocks, id, index + step))}
              className="flex size-11 cursor-pointer items-center justify-center rounded-lg text-cream hover:bg-panel disabled:cursor-default disabled:opacity-30"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className={`size-6 ${step > 0 ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 15l7-7 7 7" />
              </svg>
            </button>
          ))}
        </li>
      ))}
    </ol>
  )
}

/** Texto, cartas da vitrine e ordem dos blocos do próprio perfil. */
export function ProfileEditor({ profile, items, onSaved }: { profile: Profile; items: readonly Item[]; onSaved: () => void }) {
  const { t } = useLang()
  const id = useId()
  const { run, busy, error } = useAction()
  const [bio, setBio] = useState(profile.bio)
  const [picked, setPicked] = useState<readonly string[]>(profile.showcase.map((item) => item.id))
  const [blocks, setBlocks] = useState<readonly BlockId[]>([...profile.blocks, ...BLOCKS.filter((block) => !profile.blocks.includes(block))])
  const stacks = useMemo(() => stacksOf(items).filter(({ top }) => top.kind !== 'coringa'), [items])
  const toggle = (same: readonly Item[]) => {
    const chosen = same.find((item) => picked.includes(item.id))
    if (chosen) setPicked(picked.filter((one) => one !== chosen.id))
    else if (same[0] && picked.length < RULES.showcaseSize) setPicked([...picked, same[0].id])
  }
  const save = () =>
    void run(async () => {
      await act(() => rpc('save_profile', { p_bio: bio, p_showcase: picked, p_blocks: blocks }), false)
      onSaved()
    })
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="font-semibold">
          {t(PROFILE.bio)}
        </label>
        <textarea id={id} value={bio} onChange={(event) => setBio(event.target.value)} maxLength={BIO_LENGTH} rows={2} className="w-full rounded-xl border-3 border-line bg-night p-3 text-lg text-white" />
      </div>
      <section className="flex flex-col gap-2">
        <h3 className="font-display text-2xl">{t(PROFILE.order)}</h3>
        <p className="text-soft">{t(PROFILE.dragNote)}</p>
        <BlockOrder blocks={blocks} onChange={setBlocks} />
      </section>
      <section className="flex flex-col gap-2">
        <h3 className="font-display text-2xl">{t(PROFILE.pickShowcase, { count: picked.length, max: RULES.showcaseSize })}</h3>
        <ul className={ITEM_GRID}>
          {stacks.map((stack) => {
            const selected = stack.items.some((item) => picked.includes(item.id))
            return (
              <li key={stack.key}>
                <ItemCard item={{ ...stack.top, busy: null }} selected={selected} disabled={!selected && picked.length >= RULES.showcaseSize} onClick={() => toggle(stack.items)} />
              </li>
            )
          })}
        </ul>
      </section>
      <div className="sticky -bottom-4 -mx-4 -mb-4 flex flex-col gap-2 border-t-3 border-night bg-panel p-4">
        <ErrorNote error={error} />
        <Button tone="energy" disabled={busy} onClick={save}>
          {t(PROFILE.save)}
        </Button>
      </div>
    </div>
  )
}
