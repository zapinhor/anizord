import type { Metadata } from 'next'
import { GuideScreen } from '@/ui/guide-screen'

export const metadata: Metadata = { title: 'Como jogar' }

export default function Page() {
  return <GuideScreen />
}
