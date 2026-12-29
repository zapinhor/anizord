import { FUSION_PARTS } from '@/data/moves'
import type { GameText } from '@/data/text'
import type { Crew } from './robot'

/** Consoantes + vogais, com "n" ou "r" final quando não puxa a próxima vogal. */
const SYLLABLE = /[^aeiouy]*[aeiou]+(?:[nr](?![aeiouy]))?|[^aeiou]+y|[^aeiou]+$/gi

export function syllablesOf(word: string): string[] {
  return word.toLowerCase().match(SYLLABLE) ?? []
}

function syllablesOfPilot(fullName: string): string[] {
  // "J.D. Morrison" e "Jean-Pierre" viram só letras.
  const firstName = (fullName.split(' ')[0] ?? fullName).normalize('NFD').replace(/[^a-z]/gi, '')
  const syllables = syllablesOf(firstName)
  return syllables.length > 0 ? syllables : [firstName.toLowerCase()]
}

/** Nome automático: começo da cabeça, meio do braço direito e fim das pernas. */
export function autoName(crew: Crew): string {
  const head = syllablesOfPilot(crew.cabeca.name)
  const arm = syllablesOfPilot(crew.bracoDireito.name)
  const legs = syllablesOfPilot(crew.pernas.name)
  const pieces = [head[0], arm[Math.floor(arm.length / 2)], legs[legs.length - 1]]
  const name = pieces.filter((piece, index) => piece !== pieces[index - 1]).join('')
  return name.charAt(0).toUpperCase() + name.slice(1)
}

/** Nome do Golpe Fusão: a arma dá o substantivo, e a cabeça dá o adjetivo. */
export function fusionName(crew: Crew): GameText {
  const { noun } = FUSION_PARTS[crew.bracoDireito.classId]
  const { adjective } = FUSION_PARTS[crew.cabeca.classId]
  return { pt: `${noun.pt} ${adjective.pt}`, en: `${adjective.en} ${noun.en}` }
}
