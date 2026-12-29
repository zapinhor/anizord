'use client'

import { LANGS, type Lang } from '@/data/text'
import { LOCALES } from './translate'
import { UI } from './ui'
import { setLang, useLang } from './use-lang'

const NAMES: Readonly<Record<Lang, string>> = { pt: 'Português', en: 'English' }

export function LanguageSwitch() {
  const { lang, t } = useLang()
  return (
    <div role="group" aria-label={t(UI.language)} className="flex shrink-0 gap-1 rounded-xl bg-ink p-1">
      {LANGS.map((option) => (
        <button
          key={option}
          type="button"
          lang={LOCALES[option]}
          aria-pressed={option === lang}
          onClick={() => setLang(option)}
          className={`min-h-10 flex-1 cursor-pointer rounded-lg px-3 font-bold ${
            option === lang ? 'bg-gold text-ink' : 'text-white'
          }`}
        >
          {NAMES[option]}
        </button>
      ))}
    </div>
  )
}
