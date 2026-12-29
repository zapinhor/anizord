import type { Metadata, Viewport } from 'next'
import { Barlow_Condensed, Barlow_Semi_Condensed } from 'next/font/google'
import type { ReactNode } from 'react'
import { GAME_NAME } from '@/config'
import { AppShell } from '@/ui/app-shell'
import './globals.css'

const display = Barlow_Condensed({ weight: '700', subsets: ['latin'], variable: '--font-barlow-condensed' })
const text = Barlow_Semi_Condensed({ weight: ['500', '600', '700'], subsets: ['latin'], variable: '--font-barlow' })

export const metadata: Metadata = {
  title: { default: GAME_NAME, template: `%s | ${GAME_NAME}` },
  description: 'Monte um mecha com 5 pilotos e veja no que dá. Projeto de fã, gratuito. / Build a mecha with 5 pilots. Free fan project.',
}

export const viewport: Viewport = { themeColor: '#181324' }

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${text.variable}`}>
      <body className="font-sans font-medium">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  )
}
