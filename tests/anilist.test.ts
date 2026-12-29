import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { parseAniListResponse } from '../scripts/lib/parse-anilist'
import { DEFAULT_WAIT_SECONDS, MAX_ATTEMPTS, requestAniList } from '../scripts/lib/request-anilist'
import { updatePilotsFile } from '../scripts/lib/update-pilots'
import { ANIMES } from '@/data/animes'
import fixture from './fixtures/anilist-response.json'

const copy = () => structuredClone(fixture)
const TOTAL = ANIMES.reduce((sum, { characters }) => sum + characters.length, 0)

describe('leitura da resposta do AniList', () => {
  it('lê todos os pilotos da lista, do mais para o menos favoritado', () => {
    const pilots = parseAniListResponse(fixture)
    expect(pilots).toHaveLength(TOTAL)
    const favourites = pilots.map((pilot) => pilot.favourites)
    expect(favourites).toEqual([...favourites].sort((a, b) => b - a))
  })

  it('guarda só os campos combinados', () => {
    for (const pilot of parseAniListResponse(fixture)) {
      expect(Object.keys(pilot).sort()).toEqual(
        ['animeId', 'animeImage', 'animeName', 'favourites', 'id', 'image', 'name', 'siteUrl'],
      )
    }
  })

  it('mantém só um registro quando o personagem está em dois animes', () => {
    const [first, second] = ANIMES
    const animes = [first!, { ...second!, characters: [first!.characters[0]!, ...second!.characters] }]
    const pilots = parseAniListResponse(fixture, animes)
    expect(pilots).toHaveLength(first!.characters.length + second!.characters.length)
    expect(pilots.filter(({ id }) => id === first!.characters[0]).map(({ animeId }) => animeId)).toEqual([first!.id])
  })

  it('usa o título romaji quando não há título em inglês', () => {
    const body = copy()
    Object.assign(body.data.Page.media[0]!.title, { english: null })
    expect(parseAniListResponse(body).some((pilot) => pilot.animeName === 'NARUTO')).toBe(true)
  })

  it('usa a capa quando a obra não tem banner', () => {
    const body = copy()
    const media = body.data.Page.media[0]!
    Object.assign(media, { bannerImage: null })
    expect(parseAniListResponse(body).find((pilot) => pilot.animeId === media.id)?.animeImage).toBe(media.coverImage.extraLarge)
  })

  it('recusa o campo "errors" mesmo com dados junto', () => {
    const body = { ...copy(), errors: [{ message: 'Cannot query field', status: 400 }] }
    expect(() => parseAniListResponse(body)).toThrow('Cannot query field')
  })

  it.each([
    ['anime ausente', (b: typeof fixture) => b.data.Page.media.pop()],
    ['personagem ausente', (b: typeof fixture) => b.data.characters1.characters.pop()],
    ['nome vazio', (b: typeof fixture) => (b.data.characters1.characters[0]!.name.full = '')],
    ['link de outro site', (b: typeof fixture) => (b.data.characters1.characters[0]!.siteUrl = 'javascript:alert(1)')],
    ['imagem de outro site', (b: typeof fixture) => (b.data.characters1.characters[0]!.image.large = 'https://exemplo.com/a.png')],
    ['personagem sem imagem', (b: typeof fixture) => (b.data.characters1.characters[0]!.image.large = 'https://s4.anilist.co/file/anilistcdn/character/large/default.jpg')],
  ])('recusa resposta com %s', (_label, damage) => {
    const body = copy()
    damage(body)
    expect(() => parseAniListResponse(body)).toThrow(/Resposta (incompleta|inválida)/)
  })

  it.each([null, 'texto', [], {}, { data: null }])('recusa corpo inesperado: %j', (body) => {
    expect(() => parseAniListResponse(body)).toThrow()
  })
})

describe('chamada ao AniList', () => {
  const limited = (headers: HeadersInit = {}) => new Response('{}', { status: 429, headers })
  const setup = (...responses: Response[]) => {
    const fetchMock = vi.fn<typeof fetch>()
    for (const response of responses) fetchMock.mockResolvedValueOnce(response)
    return { fetch: fetchMock, sleep: vi.fn(async () => {}), log: vi.fn() }
  }

  it('espera o Retry-After e tenta de novo', async () => {
    const deps = setup(limited({ 'Retry-After': '7' }), Response.json(fixture))
    await expect(requestAniList(deps)).resolves.toEqual(fixture)
    expect(deps.sleep).toHaveBeenCalledExactlyOnceWith(7000)
  })

  it('usa a espera padrão se o Retry-After não vier', async () => {
    const deps = setup(limited(), Response.json(fixture))
    await requestAniList(deps)
    expect(deps.sleep).toHaveBeenCalledExactlyOnceWith(DEFAULT_WAIT_SECONDS * 1000)
  })

  it('desiste depois de 3 tentativas', async () => {
    const header = { 'Retry-After': '1' }
    const deps = setup(limited(header), limited(header), limited(header))
    await expect(requestAniList(deps)).rejects.toThrow('3 tentativas')
    expect(deps.fetch).toHaveBeenCalledTimes(MAX_ATTEMPTS)
    expect(deps.sleep).toHaveBeenCalledTimes(MAX_ATTEMPTS - 1)
  })

  it('não insiste em outros erros', async () => {
    const deps = setup(Response.json({ errors: [{ message: 'fora do ar' }] }, { status: 500 }))
    await expect(requestAniList(deps)).rejects.toThrow('500: fora do ar')
    expect(deps.fetch).toHaveBeenCalledTimes(1)
  })
})

describe('gravação do pilots.json', () => {
  let folder: string
  let file: string
  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), 'pilots-'))
    file = join(folder, 'pilots.json')
    await writeFile(file, 'anterior')
  })
  afterEach(() => rm(folder, { recursive: true, force: true }))

  it('grava a lista nova', async () => {
    await updatePilotsFile(file, async () => fixture)
    expect(JSON.parse(await readFile(file, 'utf8'))).toHaveLength(TOTAL)
    expect(await readdir(folder)).toEqual(['pilots.json'])
  })

  it.each([
    ['a rede falha', async () => { throw new Error('sem rede') }],
    ['a resposta vem com erro', async () => ({ data: null, errors: [{ message: 'x' }] })],
  ])('mantém o arquivo anterior quando %s', async (_label, request) => {
    await expect(updatePilotsFile(file, request)).rejects.toThrow()
    expect(await readFile(file, 'utf8')).toBe('anterior')
  })
})
