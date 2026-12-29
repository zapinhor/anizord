import type { Metadata } from 'next'
import { LoginScreen } from '@/ui/login-screen'

export const metadata: Metadata = { title: 'Entrar' }

export default function Page() {
  return <LoginScreen />
}
