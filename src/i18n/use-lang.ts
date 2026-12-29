'use client'

import { useCallback, useSyncExternalStore } from 'react'
import type { GameText, Lang } from '@/data/text'
import { DEFAULT_LANG, detectLang, isLang, LOCALES, translate } from './translate'

const STORAGE_KEY = 'anizord:idioma'
const listeners = new Set<() => void>()
let current: Lang | null = null

function readLang(): Lang {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (isLang(saved)) return saved
  } catch {
    // Navegador sem armazenamento: segue pelo idioma do sistema.
  }
  return detectLang(window.navigator.languages)
}

function getLang(): Lang {
  current ??= readLang()
  return current
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  document.documentElement.lang = LOCALES[getLang()]
  return () => listeners.delete(listener)
}

export function setLang(lang: Lang): void {
  current = lang
  document.documentElement.lang = LOCALES[lang]
  try {
    window.localStorage.setItem(STORAGE_KEY, lang)
  } catch {
    // Sem armazenamento, a escolha vale só até fechar a página.
  }
  listeners.forEach((listener) => listener())
}

export function useLang() {
  const lang = useSyncExternalStore(subscribe, getLang, () => DEFAULT_LANG)
  const t = useCallback((text: GameText, values?: Readonly<Record<string, string | number>>) => translate(text, lang, values), [lang])
  return { lang, t }
}
