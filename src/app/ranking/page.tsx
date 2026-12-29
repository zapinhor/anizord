import type { Metadata } from 'next'
import { RankingScreen } from '@/ui/ranking-screen'

export const metadata: Metadata = { title: 'Ranking' }

export default function Page() {
  return <RankingScreen />
}
