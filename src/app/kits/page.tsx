import type { Metadata } from 'next'
import { Suspense } from 'react'
import { KitsScreen } from '@/ui/kits-screen'

export const metadata: Metadata = { title: 'Kits' }

export default function Page() {
  return (
    <Suspense>
      <KitsScreen />
    </Suspense>
  )
}
