import type { Metadata } from 'next'
import { CollectionScreen } from '@/ui/collection-screen'

export const metadata: Metadata = { title: 'Coleção' }

export default function Page() {
  return <CollectionScreen />
}
