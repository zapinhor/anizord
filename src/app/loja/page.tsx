import type { Metadata } from 'next'
import { ShopScreen } from '@/ui/shop-screen'

export const metadata: Metadata = { title: 'Loja' }

export default function Page() {
  return <ShopScreen />
}
