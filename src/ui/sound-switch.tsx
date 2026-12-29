'use client'

import { useEffect } from 'react'
import { play } from '@/audio/engine'
import { click } from '@/audio/sounds'
import { PACKS } from '@/i18n/packs'
import { useLang } from '@/i18n/use-lang'
import { setSoundOn, useSoundOn } from '@/state/sound'

export function SoundSwitch() {
  const { t } = useLang()
  const on = useSoundOn()
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => {
        setSoundOn(!on)
        // Ao desligar, o clique já soou; ao ligar, este é o primeiro som.
        if (!on) play(click)
      }}
      className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 font-bold text-cream hover:bg-panel"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
        <path d={on ? 'M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11' : 'M16 9.5l5 5M21 9.5l-5 5'} />
      </svg>
      {t(PACKS.sound)} <span className="ml-auto text-soft">{t(on ? PACKS.soundOn : PACKS.soundOff)}</span>
    </button>
  )
}

/** Um som curto em todo botão e link, sem cada tela precisar pedir. */
export function useClickSound(): void {
  useEffect(() => {
    const listen = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('button, a[href], summary')) play(click)
    }
    // Na descida, para soar antes de a tela trocar.
    document.addEventListener('click', listen, true)
    return () => document.removeEventListener('click', listen, true)
  }, [])
}
