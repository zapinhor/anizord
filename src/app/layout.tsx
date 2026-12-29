import type { Metadata, Viewport } from 'next'
import { Barlow_Semi_Condensed, Dela_Gothic_One } from 'next/font/google'
import type { ReactNode } from 'react'
import { GAME_NAME } from '@/config'
import './globals.css'

const dela = Dela_Gothic_One({ weight: '400', subsets: ['latin'], variable: '--font-dela' })
const barlow = Barlow_Semi_Condensed({
  weight: ['500', '600', '700'],
  subsets: ['latin'],
  variable: '--font-barlow',
})

export const metadata: Metadata = {
  title: GAME_NAME,
  description: 'Monte um robô gigante com 5 pilotos e veja no que dá. Projeto de fã, gratuito.',
}

export const viewport: Viewport = { themeColor: '#14172a' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${dela.variable} ${barlow.variable}`}>
      <body className="font-sans font-medium">{children}</body>
    </html>
  )
}
