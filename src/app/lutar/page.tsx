import type { Metadata } from 'next'
import { FightScreen } from '@/ui/fight-screen'

export const metadata: Metadata = { title: 'Lutar' }

export default function Page() {
  return <FightScreen />
}
