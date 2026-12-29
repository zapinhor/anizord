import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ShopScreen } from '@/ui/shop-screen'

export const metadata: Metadata = { title: 'Loja' }

export default function Page() {
  return (
    <Suspense>
      <ShopScreen />
    </Suspense>
  )
}
