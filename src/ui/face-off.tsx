'use client'

import type { ReactNode } from 'react'
import type { RobotBuild } from '@/game/robot'
import { RIVAL } from '@/i18n/arena'
import { useLang } from '@/i18n/use-lang'
import { setsOf } from '@/render/battle/rig'
import { RobotArt } from './robot-art'

interface FaceOffProps {
  readonly left: RobotBuild
  /** null: ainda não se sabe quem vem. */
  readonly right: RobotBuild | null
  /** Legenda de cada lado, embaixo dos robôs. */
  readonly captions: readonly [ReactNode, ReactNode]
}

/** Dois robôs frente a frente, antes da luta. */
export function FaceOff({ left, right, captions }: FaceOffProps) {
  const { t } = useLang()
  return (
    <div>
      <div className="halftone relative grid grid-cols-2 items-end border-b-3 border-night px-1 pt-3">
        <RobotArt sets={setsOf(left.parts)} weapons={left.weapons} label={left.name} className="mx-auto w-full max-w-64" />
        {right ? (
          <RobotArt key={right.name} sets={setsOf(right.parts)} weapons={right.weapons} label={right.name} className="mx-auto w-full max-w-64 -scale-x-100 animate-pop" />
        ) : (
          <span aria-hidden="true" className="self-center text-center font-display text-7xl text-ink/30">?</span>
        )}
        <span className="absolute top-1/2 left-1/2 -translate-1/2 -rotate-6 rounded-xl border-4 border-night bg-flame px-3 font-display text-4xl text-ink">{t(RIVAL.versus)}</span>
      </div>
      <div className="grid grid-cols-2 gap-3 p-3">
        <div className="min-w-0">{captions[0]}</div>
        <div className="min-w-0 text-right">{captions[1]}</div>
      </div>
    </div>
  )
}
