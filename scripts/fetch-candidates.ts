import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { ANIMES } from '../src/data/animes'
import { ANILIST_ENDPOINT } from './lib/request-anilist'

/** Os mais queridos de cada obra que ainda não estão no jogo: é deles que o comitê escolhe. */
const PER_ANIME = 4
const FILE = fileURLToPath(new URL('../src/data/candidates.json', import.meta.url))
const IMAGE_PREFIX = 'https://s4.anilist.co/file/anilistcdn/'

interface Node {
  readonly id: number
  readonly name: { readonly full: string }
  readonly image: { readonly large: string }
  readonly favourites: number
}

const query = `query {
${ANIMES.map(({ id }) => `  a${id}: Media(id: ${id}) { characters(sort: [FAVOURITES_DESC], perPage: 25) { nodes { id name { full } image { large } favourites } } }`).join('\n')}
}`

const used = new Set(ANIMES.flatMap(({ characters }) => characters))
const response = await fetch(ANILIST_ENDPOINT, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  body: JSON.stringify({ query }),
  signal: AbortSignal.timeout(20_000),
})
if (!response.ok) throw new Error(`O AniList respondeu ${response.status}`)
const { data } = (await response.json()) as { data: Record<string, { characters: { nodes: Node[] } } | null> }

const candidates = ANIMES.flatMap(({ id: animeId }) => {
  const nodes = data[`a${animeId}`]?.characters.nodes
  if (!nodes) throw new Error(`Resposta incompleta: faltou o anime ${animeId}`)
  return nodes
    .filter(({ id, name, image }) => !used.has(id) && name.full !== 'Narrator' && image.large.startsWith(IMAGE_PREFIX) && !image.large.includes('/default.'))
    .slice(0, PER_ANIME)
    .map(({ id, name, image }) => {
      used.add(id)
      return { id, name: name.full, image: image.large, animeId }
    })
})
await writeFile(FILE, `${JSON.stringify(candidates, null, 2)}\n`, 'utf8')
console.log(`${candidates.length} candidatos gravados em src/data/candidates.json`)
