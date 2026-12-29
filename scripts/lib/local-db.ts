import { PGlite } from '@electric-sql/pglite'
import { readdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const DB_DIR = fileURLToPath(new URL('../../db/', import.meta.url))

/** O que a Neon já traz pronto e as migrations usam. */
const NEON_STUB = `
  create role anonymous nologin;
  create role authenticated nologin;
  create schema auth;
  create function auth.user_id() returns text language sql stable
    as $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub' $$;
  grant usage on schema public to anonymous, authenticated;
`

export class RpcError extends Error {}

/** Postgres em memória com as mesmas migrations da Neon. Só para testes e uso local. */
export class LocalDb {
  private constructor(readonly pg: PGlite) {}

  static async create(): Promise<LocalDb> {
    const pg = await PGlite.create()
    await pg.exec(NEON_STUB)
    const migrations = (await readdir(`${DB_DIR}migrations`)).filter((file) => file.endsWith('.sql')).sort()
    for (const file of migrations) await pg.exec(await readFile(`${DB_DIR}migrations/${file}`, 'utf8'))
    await pg.exec(await readFile(`${DB_DIR}catalog.sql`, 'utf8'))
    return new LocalDb(pg)
  }

  /** Chama uma função como a Data API faria: papel do login e dados do token. */
  async rpc(userId: string | null, name: string, args: Readonly<Record<string, unknown>> = {}): Promise<unknown> {
    if (!/^[a-z_]+$/.test(name)) throw new RpcError('funcao-invalida')
    const keys = Object.keys(args)
    if (keys.some((key) => !/^[a-z_]+$/.test(key))) throw new RpcError('funcao-invalida')
    const params = keys.map((key, index) => `${key} => $${index + 1}`).join(', ')
    return this.pg.transaction(async (tx) => {
      await tx.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(userId ? { sub: userId } : {})])
      await tx.exec(`set local role ${userId ? 'authenticated' : 'anonymous'}`)
      const { rows } = await tx.query<{ result: unknown }>(`select public.${name}(${params}) as result`, Object.values(args))
      return rows[0]?.result ?? null
    })
  }
}
