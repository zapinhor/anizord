import type { Metadata } from 'next'
import { CommitteeScreen } from '@/ui/committee-screen'

export const metadata: Metadata = { title: 'Comitê' }

export default function Page() {
  return <CommitteeScreen />
}
