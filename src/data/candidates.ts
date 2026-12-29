import rawCandidates from './candidates.json'

/** Personagem que ainda não está no jogo e pode ser votado. Gerado por "npm run candidates". */
export interface Candidate {
  readonly id: number
  readonly name: string
  /** Endereço da imagem oficial no servidor do AniList. */
  readonly image: string
  readonly animeId: number
}

export const CANDIDATES: readonly Candidate[] = rawCandidates
