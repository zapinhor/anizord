import type { Metadata } from 'next'
import { Suspense } from 'react'
import { ProfileScreen } from '@/ui/profile-screen'

export const metadata: Metadata = { title: 'Perfil' }

export default function Page() {
  return (
    <Suspense>
      <ProfileScreen />
    </Suspense>
  )
}
