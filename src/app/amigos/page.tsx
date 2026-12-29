import type { Metadata } from 'next'
import { Suspense } from 'react'
import { FriendsScreen } from '@/ui/friends-screen'

export const metadata: Metadata = { title: 'Amigos' }

export default function Page() {
  return (
    <Suspense>
      <FriendsScreen />
    </Suspense>
  )
}
