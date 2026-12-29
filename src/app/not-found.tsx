import type { Metadata } from 'next'
import { MissingScreen } from '@/ui/missing-screen'

export const metadata: Metadata = { title: 'Página não encontrada' }

export default function NotFound() {
  return <MissingScreen />
}
