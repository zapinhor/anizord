import { beforeAll, describe, expect, it } from 'vitest'
import { CANDIDATES } from '@/data/candidates'
import { RULES } from '@/data/economy'
import { PILOTS } from '@/data/pilots'
import type { Committee, FeedEntry, Notice, Proposal, VoteChoice } from '@/net/types'
import { openDb, type Player } from './helpers'

let game: Awaited<ReturnType<typeof openDb>>
beforeAll(async () => {
  game = await openDb()
})

const load = (player: Player) => player.call<Committee>('get_proposals')
const suggest = async (player: Player, index: number) => (await player.call<{ id: number }>('suggest_candidate', { p_candidate: CANDIDATES[index]?.id })).id
const vote = (player: Player, id: number, choice: VoteChoice) => player.call<{ coins: number; status: Proposal['status'] }>('vote_proposal', { p_proposal: id, p_choice: choice })
const find = async (player: Player, id: number) => (await load(player)).proposals.find((one) => one.id === id)

describe('comitê', () => {
  it('sugerir abre a votação; repetir, passar do limite ou inventar alguém não', async () => {
    const [ana, beto] = [await game.player('CmAna'), await game.player('CmBeto')]
    const id = await suggest(ana, 0)
    expect(await find(beto, id)).toMatchObject({ candidate: CANDIDATES[0]?.id, status: 'aberta', author: 'CmAna', mine: false, yes: 0, choice: null })
    expect((await beto.state()).committee).toBe(1)
    await expect(suggest(beto, 0)).rejects.toThrow('sugestao-repetida')
    await expect(beto.call('suggest_candidate', { p_candidate: 1 })).rejects.toThrow('voto-invalido')
    await suggest(ana, 1)
    await suggest(ana, 2)
    expect((await load(ana)).suggestionsLeft).toBe(0)
    await expect(suggest(ana, 3)).rejects.toThrow('limite-de-sugestoes')
    await game.advance(24)
    expect((await load(ana)).suggestionsLeft).toBe(RULES.suggestionsPerDay)
  })

  it('votar paga uma vez, dá para mudar, e a mesa vale o dobro', async () => {
    const [caio, duda] = [await game.player('CmCaio'), await game.player('CmDuda')]
    const person = CANDIDATES[10]
    const own = PILOTS.filter(({ animeId }) => animeId === person?.animeId)
    for (const pilot of own) await caio.give('piloto', String(pilot.id))
    const id = await suggest(duda, 10)
    const seats = (await find(caio, id))?.seats ?? []
    expect(seats.length).toBeLessThanOrEqual(RULES.committeeSeats)
    expect(seats[0]).toMatchObject({ name: 'CmCaio', mine: true, voted: false })
    const before = (await caio.state()).player.coins
    expect(await vote(caio, id, 'nao')).toEqual({ coins: RULES.voteCoins, status: 'aberta' })
    expect(await find(caio, id)).toMatchObject({ yes: 0, no: 2, choice: 'nao' })
    expect(await vote(caio, id, 'sim')).toEqual({ coins: 0, status: 'aberta' })
    expect(await find(caio, id)).toMatchObject({ yes: 2, no: 0, choice: 'sim' })
    expect((await caio.state()).player.coins).toBe(before + RULES.voteCoins)
    await expect(vote(caio, id, 'talvez' as VoteChoice)).rejects.toThrow('voto-invalido')
    await expect(vote(caio, 9999, 'sim')).rejects.toThrow('votacao-encerrada')
  })

  it('no prazo vale a maioria: avisa quem sugeriu, vai para o mural e fecha a urna', async () => {
    const [eva, fabi] = [await game.player('CmEva'), await game.player('CmFabi')]
    const [yes, no] = [await suggest(eva, 20), await suggest(eva, 21)]
    await vote(fabi, yes, 'sim')
    await vote(fabi, no, 'abster')
    await game.advance(RULES.proposalHours)
    expect(await find(eva, yes)).toMatchObject({ status: 'aprovada' })
    expect(await find(eva, no)).toMatchObject({ status: 'recusada', abstain: expect.any(Number) as number })
    await expect(vote(eva, yes, 'nao')).rejects.toThrow('votacao-encerrada')
    const kinds = (await eva.call<Notice[]>('get_notices')).map(({ kind }) => kind)
    expect(kinds).toEqual(expect.arrayContaining(['sugestao-aprovada', 'sugestao-recusada']))
    const feed = await fabi.call<FeedEntry[]>('get_feed')
    expect(feed.find(({ kind }) => kind === 'comite')).toMatchObject({ player: 'CmEva', data: { candidate: CANDIDATES[20]?.id } })
    // Aprovado não volta; recusado, só depois de uns dias.
    await expect(suggest(fabi, 20)).rejects.toThrow('sugestao-repetida')
    await expect(suggest(fabi, 21)).rejects.toThrow('sugestao-repetida')
    await game.advance(24 * RULES.proposalReturnDays + 1)
    expect(await suggest(fabi, 21)).toBeGreaterThan(no)
  })

  it('com votos bastantes a decisão sai na hora', async () => {
    const author = await game.player('CmGabi')
    const id = await suggest(author, 30)
    let status: string = 'aberta'
    let voters = 0
    while (status === 'aberta' && voters < RULES.proposalVotes) {
      voters += 1
      ;({ status } = await vote(await game.player(`CmVoto${voters}`), id, 'sim'))
    }
    expect(status).toBe('aprovada')
  })

  it('paga no máximo uns votos por dia, e a figurinha não conta voto', async () => {
    const hugo = await game.player('CmHugo')
    const authors = await Promise.all([1, 2, 3, 4].map((number) => game.player(`CmAutor${number}`)))
    const ids: number[] = []
    for (const [turn, author] of authors.entries()) for (let index = 0; index < 3; index += 1) ids.push(await suggest(author, 40 + turn * 3 + index))
    const paid = []
    for (const id of ids) paid.push((await vote(hugo, id, 'abster')).coins)
    expect(paid.filter((coins) => coins > 0)).toHaveLength(RULES.paidVotesPerDay)
    expect((await load(hugo)).paidLeft).toBe(0)
    const [first = 0] = ids
    const { yes, no } = (await find(hugo, first)) ?? {}
    await hugo.call('react_proposal', { p_proposal: first, p_sticker: 'uau' })
    await hugo.call('react_proposal', { p_proposal: first, p_sticker: 'boa' })
    expect(await find(hugo, first)).toMatchObject({ yes, no, reactions: { boa: 1 }, reaction: 'boa' })
    await hugo.call('react_proposal', { p_proposal: first, p_sticker: null })
    expect(await find(hugo, first)).toMatchObject({ reactions: {}, reaction: null })
  })
})
