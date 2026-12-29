import type { Metadata } from 'next'
import { AuctionsScreen } from '@/ui/auctions-screen'

export const metadata: Metadata = { title: 'Leilões' }

export default function Page() {
  return <AuctionsScreen />
}
