import type { Metadata } from 'next'
import { CupScreen } from '@/ui/cup-screen'

export const metadata: Metadata = { title: 'Campeonato' }

export default function Page() {
  return <CupScreen />
}
