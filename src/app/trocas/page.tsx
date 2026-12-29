import type { Metadata } from 'next'
import { Suspense } from 'react'
import { TradesScreen } from '@/ui/trades-screen'

export const metadata: Metadata = { title: 'Trocas' }

export default function Page() {
  return (
    <Suspense>
      <TradesScreen />
    </Suspense>
  )
}
