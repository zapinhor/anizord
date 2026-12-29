import Link from 'next/link'
import { lookClass, type Look } from '@/data/cosmetics'

export const profileHref = (name: string) => `/perfil/?nome=${encodeURIComponent(name)}`

/** Nome de jogador que leva ao perfil, com o estilo que a pessoa escolheu. */
export function PlayerName({ name, look = {}, className = '' }: { name: string; look?: Look; className?: string }) {
  return (
    <Link href={profileHref(name)} className={`font-bold underline-offset-4 hover:underline ${lookClass(look, 'nome')} ${className}`}>
      {name}
    </Link>
  )
}
