import { LANGS, type GameText, type Lang } from '@/data/text'

export const DEFAULT_LANG: Lang = 'pt'

export const LOCALES: Readonly<Record<Lang, string>> = { pt: 'pt-BR', en: 'en' }

export function isLang(value: unknown): value is Lang {
  return LANGS.some((lang) => lang === value)
}

/** Idioma do navegador: português para qualquer "pt", inglês para o resto. */
export function detectLang(languages: readonly string[]): Lang {
  const first = languages[0]
  if (!first) return DEFAULT_LANG
  return first.toLowerCase().startsWith('pt') ? 'pt' : 'en'
}

/** Escolhe o idioma e troca cada {chave} pelo valor. */
export function translate(text: GameText, lang: Lang, values: Readonly<Record<string, string | number>> = {}): string {
  return text[lang].replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = values[key]
    if (value === undefined) return match
    return typeof value === 'number' ? value.toLocaleString(LOCALES[lang]) : value
  })
}
