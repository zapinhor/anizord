'use client'

import { useState } from 'react'
import type { Pilot } from '@/data/pilots'
import { ClassBadge } from './class-icon'

interface PilotPhotoProps {
  readonly pilot: Pick<Pilot, 'classId' | 'image'>
  readonly className?: string
}

/**
 * Imagem oficial do personagem, carregada do AniList. O nome sempre aparece ao lado,
 * por isso ela não tem texto alternativo. Se não carregar, entra o símbolo do poder.
 */
export function PilotPhoto({ pilot, className = '' }: PilotPhotoProps) {
  const [broken, setBroken] = useState(false)
  if (broken) {
    return (
      <span className={`halftone flex items-center justify-center ${className}`}>
        <ClassBadge id={pilot.classId} className="h-3/4 w-3/4" />
      </span>
    )
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- imagem de outro servidor em site estático, sem otimizador
    <img
      src={pilot.image}
      alt=""
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      ref={(image) => {
        // Falha que aconteceu antes de a página ligar o onError.
        if (image?.complete && image.naturalWidth === 0) setBroken(true)
      }}
      onError={() => setBroken(true)}
      className={`bg-sand object-cover object-top ${className}`}
    />
  )
}

/** Banner oficial da obra. Sem ele, sobra o fundo claro do jogo. */
export function AnimeBanner({ src, className = '' }: { src: string; className?: string }) {
  const [broken, setBroken] = useState(false)
  if (broken) return <span className={`halftone block ${className}`} />
  return (
    // eslint-disable-next-line @next/next/no-img-element -- idem
    <img src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBroken(true)} className={`bg-sand object-cover ${className}`} />
  )
}
