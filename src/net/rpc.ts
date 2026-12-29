import { forgetToken, getToken } from './auth'
import { DATA_URL, field, GameError, request } from './request'
import { tracked } from '@/state/loading'
import type { Rpc } from './types'

/** Chama uma função do banco. Ele confere tudo de novo: aqui só vai o pedido. */
export const rpc = <T extends keyof Rpc>(name: T, args: Rpc[T][0]): Promise<Rpc[T][1]> => tracked(call(name, args))

/** Pedido que se repete sozinho: não mostra a barra de carregamento. */
export const quietRpc = <T extends keyof Rpc>(name: T, args: Rpc[T][0]): Promise<Rpc[T][1]> => call(name, args)

async function call<T extends keyof Rpc>(name: T, args: Rpc[T][0]): Promise<Rpc[T][1]> {
  if (!DATA_URL) throw new GameError('contas-desligadas')
  for (let attempt = 0; ; attempt += 1) {
    const { status, body } = await request(`${DATA_URL}/rpc/${name}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await getToken()}` },
      body: JSON.stringify(args),
    })
    if (status >= 200 && status < 300) return body as Rpc[T][1]
    // Crachá vencido no meio do caminho: pega outro e tenta uma vez só.
    if (status === 401 && attempt === 0) {
      forgetToken()
      continue
    }
    if (status === 401) throw new GameError('sem-login')
    if (field(body, 'code') === 'P0001') throw new GameError(field(body, 'message') ?? 'inesperado')
    throw new GameError(status >= 500 ? 'sem-conexao' : 'inesperado')
  }
}
