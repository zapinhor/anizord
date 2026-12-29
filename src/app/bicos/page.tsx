import type { Metadata } from 'next'
import { GigsScreen } from '@/ui/gigs-screen'

export const metadata: Metadata = { title: 'Bicos' }

export default function Page() {
  return <GigsScreen />
}
