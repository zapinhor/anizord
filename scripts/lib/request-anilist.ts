import { ANIMES } from '../../src/data/animes'

export const ANILIST_ENDPOINT = 'https://graphql.anilist.co'
export const MAX_ATTEMPTS = 3
/** Punição padrão da API quando o Retry-After não vem ou é ilegível. */
export const DEFAULT_WAIT_SECONDS = 60
const MAX_WAIT_SECONDS = 300
const TIMEOUT_MS = 20_000

/** Máximo que o AniList devolve por página. */
const PAGE_SIZE = 50

const CHARACTERS = ANIMES.flatMap(({ characters }) => characters)
const PAGES = Array.from({ length: Math.ceil(CHARACTERS.length / PAGE_SIZE) }, (_, index) => index + 1)

const QUERY = `query ($ids: [Int], $characters: [Int]) {
  Page(perPage: ${PAGE_SIZE}) {
    media(id_in: $ids) { id title { romaji english } coverImage { extraLarge } bannerImage }
  }
${PAGES.map(
  (page) => `  characters${page}: Page(page: ${page}, perPage: ${PAGE_SIZE}) {
    characters(id_in: $characters, sort: [ID]) { id name { full } image { large } favourites siteUrl }
  }`,
).join('\n')}
}`

export interface RequestDeps {
  readonly fetch: typeof fetch
  readonly sleep: (ms: number) => Promise<void>
  readonly log: (message: string) => void
}

const defaultDeps: RequestDeps = {
  fetch: (...args) => fetch(...args),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  log: (message) => console.warn(message),
}

function waitSeconds(response: Response): number {
  const header = response.headers.get('Retry-After')
  const seconds = header === null || header.trim() === '' ? Number.NaN : Number(header)
  return Number.isFinite(seconds) && seconds >= 0 ? seconds : DEFAULT_WAIT_SECONDS
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { errors?: { message?: string }[] } | null
    return body?.errors?.[0]?.message ?? 'sem detalhes'
  } catch {
    return 'sem detalhes'
  }
}

/** Faz a consulta única. Só repete em caso de 429, respeitando o Retry-After. */
export async function requestAniList(deps: RequestDeps = defaultDeps): Promise<unknown> {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const response = await deps.fetch(ANILIST_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query: QUERY, variables: {
          ids: ANIMES.map((anime) => anime.id),
          characters: CHARACTERS,
        },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })

    if (response.status === 429) {
      if (attempt === MAX_ATTEMPTS) break
      const seconds = waitSeconds(response)
      if (seconds > MAX_WAIT_SECONDS) {
        throw new Error(`O AniList pediu ${seconds}s de espera. Tente mais tarde.`)
      }
      deps.log(`Limite do AniList atingido. Esperando ${seconds}s (tentativa ${attempt} de ${MAX_ATTEMPTS}).`)
      await deps.sleep(seconds * 1000)
      continue
    }
    if (!response.ok) {
      throw new Error(`O AniList respondeu ${response.status}: ${await readErrorMessage(response)}`)
    }
    return (await response.json()) as unknown
  }
  throw new Error(`Limite do AniList atingido em ${MAX_ATTEMPTS} tentativas.`)
}
