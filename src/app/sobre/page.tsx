import type { Metadata } from 'next'
import { AboutScreen } from '@/ui/about-screen'

export const metadata: Metadata = { title: 'Sobre' }

export default function Page() {
  return <AboutScreen />
}
