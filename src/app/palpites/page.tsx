import type { Metadata } from 'next'
import { GuessScreen } from '@/ui/guess-screen'

export const metadata: Metadata = { title: 'Palpites' }

export default function Page() {
  return <GuessScreen />
}
