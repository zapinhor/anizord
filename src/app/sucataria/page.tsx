import type { Metadata } from 'next'
import { BazaarScreen } from '@/ui/bazaar-screen'

export const metadata: Metadata = { title: 'Sucataria' }

export default function Page() {
  return <BazaarScreen />
}
