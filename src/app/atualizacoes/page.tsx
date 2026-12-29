import type { Metadata } from 'next'
import { UpdatesScreen } from '@/ui/updates-screen'

export const metadata: Metadata = { title: 'Atualizações' }

export default function Page() {
  return <UpdatesScreen />
}
