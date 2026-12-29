import type { Metadata } from 'next'
import { Suspense } from 'react'
import { RankingScreen } from '@/ui/ranking-screen'

export const metadata: Metadata = { title: 'Ranking' }

export default function Page() {
  return (
    <Suspense>
      <RankingScreen />
    </Suspense>
  )
}
