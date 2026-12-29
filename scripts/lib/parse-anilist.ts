import { ANIMES, CHARACTERS_PER_ANIME, type AnimeInfo } from '../../src/data/animes'
import { comparePilots, type PilotRecord } from '../../src/data/pilot-record'

const SITE_URL_PREFIX = 'https://anilist.co/character/'

type JsonObject = Record<string, unknown>

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function objectAt(parent: JsonObject, key: string, where: string): JsonObject {
  const value = parent[key]
  if (!isObject(value)) throw new Error(`Resposta incompleta: falta "${key}" em ${where}`)
  return value
}

function arrayAt(parent: JsonObject, key: string, where: string): unknown[] {
  const value = parent[key]
  if (!Array.isArray(value)) throw new Error(`Resposta incompleta: falta a lista "${key}" em ${where}`)
  return value
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== ''
}

function describeErrors(errors: unknown): string {
  if (!Array.isArray(errors)) return 'erro sem detalhes'
  const messages = errors.map((error) =>
    isObject(error) && isText(error.message) ? error.message : 'erro sem detalhes',
  )
  return messages.join('; ')
}

function parseAnimeName(media: JsonObject, where: string): string {
  const title = objectAt(media, 'title', where)
  if (isText(title.english)) return title.english
  if (isText(title.romaji)) return title.romaji
  throw new Error(`Resposta incompleta: ${where} sem título`)
}

function parsePilot(node: unknown, animeId: number, animeName: string): PilotRecord {
  const where = `personagem de ${animeName}`
  if (!isObject(node)) throw new Error(`Resposta incompleta: ${where} inválido`)
  const { id, favourites, siteUrl } = node
  const name = objectAt(node, 'name', where).full

  if (!Number.isInteger(id) || (id as number) <= 0) throw new Error(`Resposta incompleta: ${where} sem id`)
  if (!isText(name)) throw new Error(`Resposta incompleta: personagem ${id} sem nome`)
  if (!Number.isInteger(favourites) || (favourites as number) < 0) {
    throw new Error(`Resposta incompleta: ${name} sem favoritos`)
  }
  if (!isText(siteUrl) || !siteUrl.startsWith(SITE_URL_PREFIX)) {
    throw new Error(`Resposta inválida: siteUrl inesperado em ${name}`)
  }
  return { id: id as number, name, favourites: favourites as number, siteUrl, animeId, animeName }
}

/**
 * Lê a resposta do AniList e devolve os pilotos em ordem de favoritos.
 * Lança erro se faltar qualquer dado, para nunca gravar uma lista pela metade.
 */
export function parseAniListResponse(
  body: unknown,
  animes: readonly AnimeInfo[] = ANIMES,
  perAnime: number = CHARACTERS_PER_ANIME,
): PilotRecord[] {
  if (!isObject(body)) throw new Error('Resposta inválida: o corpo não é um objeto JSON')
  if (body.errors !== undefined && body.errors !== null) {
    throw new Error(`O AniList devolveu erro: ${describeErrors(body.errors)}`)
  }

  const data = objectAt(body, 'data', 'resposta')
  const page = objectAt(data, 'Page', 'data')
  const mediaList = arrayAt(page, 'media', 'Page').filter(isObject)
  const chosen = arrayAt(objectAt(data, 'chosen', 'data'), 'characters', 'chosen').filter(isObject)
  const pilots = new Map<number, PilotRecord>()

  for (const anime of animes) {
    const media = mediaList.find((item) => item.id === anime.id)
    if (!media) throw new Error(`Resposta incompleta: faltou o anime ${anime.label} (${anime.id})`)

    const animeName = parseAnimeName(media, anime.label)
    const nodes = anime.characters
      ? chosen.filter(({ id }) => anime.characters?.includes(id as number))
      : arrayAt(objectAt(media, 'characters', anime.label), 'edges', anime.label).map((edge) => (isObject(edge) ? edge.node : undefined))
    if (nodes.length < perAnime) {
      throw new Error(`Resposta incompleta: ${anime.label} veio com ${nodes.length} de ${perAnime} personagens`)
    }
    for (const node of nodes.slice(0, perAnime)) {
      const pilot = parsePilot(node, anime.id, animeName)
      // Personagem repetido fica só no primeiro anime da lista.
      if (!pilots.has(pilot.id)) pilots.set(pilot.id, pilot)
    }
  }

  return [...pilots.values()].sort(comparePilots)
}
