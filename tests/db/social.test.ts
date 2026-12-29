import { beforeAll, describe, expect, it } from 'vitest'
import { CANDIDATES } from '@/data/candidates'
import { COSMETICS } from '@/data/cosmetics'
import { RULES } from '@/data/economy'
import { MEDAL_STATS } from '@/data/medals'
import type { CandidateVotes, Friends, Message, Notice, Profile, Ranking } from '@/net/types'
import { openDb } from './helpers'

let game: Awaited<ReturnType<typeof openDb>>
beforeAll(async () => {
  game = await openDb()
})

describe('perfil', () => {
  it('guarda texto, vitrine e ordem dos blocos, e outro jogador vê o mesmo', async () => {
    const [ana, beto] = [await game.player('SAna'), await game.player('SBeto')]
    const [a, b] = [await ana.give('piloto', '127691'), await ana.give('piloto', '27')]
    await ana.call('save_profile', { p_bio: '  Coleciono\n robôs  ', p_showcase: [b, a], p_blocks: ['medalhas', 'vitrine', 'robo', 'numeros'] })
    const seen = await beto.call<Profile>('get_profile', { p_name: 'sana' })
    expect(seen).toMatchObject({ name: 'SAna', mine: false, bio: 'Coleciono robôs', blocks: ['medalhas', 'vitrine', 'robo', 'numeros'], cosmetics: [] })
    expect(seen.showcase.map(({ id }) => id)).toEqual([b, a])
    expect(Object.keys(seen.stats).sort()).toEqual([...MEDAL_STATS].sort())
    await expect(beto.call('save_profile', { p_bio: '', p_showcase: [a], p_blocks: [] })).rejects.toThrow('itens-indisponiveis')
    await expect(ana.call('save_profile', { p_bio: 'x'.repeat(161), p_showcase: [], p_blocks: [] })).rejects.toThrow('texto-longo')
    await expect(ana.call('save_profile', { p_bio: '', p_showcase: [], p_blocks: ['robo', 'robo'] })).rejects.toThrow('inesperado')
    await expect(ana.call('get_profile', { p_name: 'ninguem' })).rejects.toThrow('sem-jogador')
  })

  it('a medalha chega uma vez, com aviso, e não se perde', async () => {
    const caio = await game.player('SCaio')
    const card = await caio.give('piloto', '127691', 5)
    await caio.state()
    const medals = async () => (await caio.call<Profile>('get_profile', { p_name: null })).medals.map(({ id }) => id)
    expect(await medals()).toEqual(expect.arrayContaining(['lendarios-bronze', 'maximo-bronze']))
    const count = async () => (await caio.call<Notice[]>('get_notices')).filter(({ kind }) => kind === 'medalha').length
    expect(await count()).toBe(1)
    await game.db.pg.query('delete from game.item where id = $1', [card])
    await caio.state()
    expect(await medals()).toContain('lendarios-bronze')
    expect(await count()).toBe(1)
  })

  it('enfeite comprado é usado na hora e aparece no ranking; o dos outros não serve', async () => {
    const [duda, eva] = [await game.player('SDuda'), await game.player('SEva')]
    const [cover, name] = [COSMETICS.find(({ kind }) => kind === 'capa'), COSMETICS.find(({ kind }) => kind === 'nome')]
    await duda.setCoins(100_000)
    await duda.call('buy_cosmetic', { p_id: cover?.id })
    await duda.call('buy_cosmetic', { p_id: name?.id })
    await expect(duda.call('buy_cosmetic', { p_id: name?.id })).rejects.toThrow('enfeite-repetido')
    await expect(eva.call('set_look', { p_kind: 'nome', p_id: name?.id })).rejects.toThrow('enfeite-invalido')
    await duda.call('set_look', { p_kind: 'capa', p_id: null })
    const ranking = await eva.call<Ranking>('get_ranking')
    expect(ranking.players.find((player) => player.name === 'SDuda')?.look).toEqual({ nome: name?.id })
    expect(ranking.near.some(({ mine }) => mine)).toBe(true)
    expect((await duda.state()).player.coins).toBe(100_000 - (cover?.price ?? 0) - (name?.price ?? 0))
  })
})

describe('amigos e conversas', () => {
  it('pedido, aceite, conversa, lidas e fim da amizade', async () => {
    const [ana, beto] = [await game.player('MAna'), await game.player('MBeto')]
    await expect(ana.call('ask_friend', { p_name: 'MAna' })).rejects.toThrow('amigo-proprio')
    await ana.call('ask_friend', { p_name: 'mbeto' })
    await expect(ana.call('ask_friend', { p_name: 'MBeto' })).rejects.toThrow('amigo-repetido')
    await expect(ana.call('send_message', { p_name: 'MBeto', p_body: 'oi', p_sticker: null })).rejects.toThrow('amigo-so')
    expect((await beto.state()).social).toBe(1)
    await beto.call('answer_friend', { p_name: 'MAna', p_accept: true })
    await ana.call('send_message', { p_name: 'MBeto', p_body: ' oi, <b>troca</b>? ', p_sticker: null })
    await ana.call('send_message', { p_name: 'MBeto', p_body: '', p_sticker: 'bora' })
    await expect(ana.call('send_message', { p_name: 'MBeto', p_body: '  ', p_sticker: 'inventada' })).rejects.toThrow('texto-vazio')
    expect((await beto.call<Friends>('get_friends')).friends[0]).toMatchObject({ name: 'MAna', unread: 2, last: { mine: false, sticker: 'bora' } })
    const chat = await beto.call<Message[]>('get_chat', { p_name: 'MAna' })
    expect(chat.map(({ body, sticker, mine }) => [body, sticker, mine])).toEqual([['oi, <b>troca</b>?', null, false], ['', 'bora', false]])
    expect((await beto.state()).social).toBe(0)
    await beto.call('drop_friend', { p_name: 'MAna' })
    await expect(beto.call('get_chat', { p_name: 'MAna' })).rejects.toThrow('amigo-so')
  })

  it('pedidos cruzados viram amizade, e quem foi bloqueado não acha mais a pessoa', async () => {
    const [caio, duda] = [await game.player('MCaio'), await game.player('MDuda')]
    await caio.call('ask_friend', { p_name: 'MDuda' })
    await duda.call('ask_friend', { p_name: 'MCaio' })
    expect((await caio.call<Friends>('get_friends')).friends).toHaveLength(1)
    await duda.call('block_player', { p_name: 'MCaio', p_on: true })
    expect((await caio.call<Friends>('get_friends')).friends).toHaveLength(0)
    await expect(caio.call('ask_friend', { p_name: 'MDuda' })).rejects.toThrow('sem-jogador')
    expect((await duda.call<Friends>('get_friends')).blocked).toEqual(['MCaio'])
    await duda.call('block_player', { p_name: 'MCaio', p_on: false })
    await caio.call('ask_friend', { p_name: 'MDuda' })
  })

  it('segura quem manda mensagens demais', async () => {
    const [eva, fabio] = [await game.player('MEva'), await game.player('MFabio')]
    await eva.call('ask_friend', { p_name: 'MFabio' })
    await fabio.call('ask_friend', { p_name: 'MEva' })
    for (let count = 0; count < 20; count += 1) await eva.call('send_message', { p_name: 'MFabio', p_body: `oi ${count}`, p_sticker: null })
    await expect(eva.call('send_message', { p_name: 'MFabio', p_body: 'mais uma', p_sticker: null })).rejects.toThrow('muitas-tentativas')
    await game.advance(0.05)
    await eva.call('send_message', { p_name: 'MFabio', p_body: 'agora sim', p_sticker: null })
  })
})

describe('comitê', () => {
  it(`cada um tem ${RULES.maxVotes} votos, e pode mudar de ideia`, async () => {
    const [ana, beto] = [await game.player('VAna'), await game.player('VBeto')]
    const ids = CANDIDATES.map(({ id }) => id)
    for (const id of ids.slice(0, RULES.maxVotes)) await ana.call('cast_vote', { p_candidate: id, p_on: true })
    await expect(ana.call('cast_vote', { p_candidate: ids[5], p_on: true })).rejects.toThrow('limite-de-votos')
    await ana.call('cast_vote', { p_candidate: ids[0], p_on: false })
    await ana.call('cast_vote', { p_candidate: ids[5], p_on: true })
    await beto.call('cast_vote', { p_candidate: ids[5], p_on: true })
    const votes = await beto.call<CandidateVotes[]>('get_committee')
    expect(votes).toHaveLength(CANDIDATES.length)
    expect(votes.find(({ id }) => id === ids[5])).toEqual({ id: ids[5], votes: 2, mine: true })
    expect(votes.find(({ id }) => id === ids[1])).toEqual({ id: ids[1], votes: 1, mine: false })
    await expect(ana.call('cast_vote', { p_candidate: 1, p_on: true })).rejects.toThrow('voto-invalido')
  })
})
