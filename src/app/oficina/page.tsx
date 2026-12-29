import type { Metadata } from 'next'
import { WorkshopScreen } from '@/ui/workshop-screen'

export const metadata: Metadata = { title: 'Oficina' }

export default function Page() {
  return <WorkshopScreen />
}
