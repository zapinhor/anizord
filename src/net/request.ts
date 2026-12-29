const clean = (value: string | undefined) => value?.trim().replace(/\/+$/, '') || null

export const AUTH_URL = clean(process.env.NEXT_PUBLIC_AUTH_URL)
export const DATA_URL = clean(process.env.NEXT_PUBLIC_DATA_URL)
/** Sem os endereços, o site funciona só no modo convidado. */
export const ONLINE = AUTH_URL !== null && DATA_URL !== null

const TIMEOUT_MS = 15_000

/** Falha com um código que a tela sabe traduzir. */
export class GameError extends Error {
  constructor(readonly code: string) {
    super(code)
    this.name = 'GameError'
  }
}

export interface Reply {
  readonly status: number
  readonly body: unknown
}

export async function request(url: string, init: RequestInit): Promise<Reply> {
  let response: Response
  try {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS), cache: 'no-store' })
  } catch {
    throw new GameError('sem-conexao')
  }
  const text = await response.text().catch(() => '')
  try {
    return { status: response.status, body: text ? JSON.parse(text) : null }
  } catch {
    return { status: response.status, body: null }
  }
}

export function field(body: unknown, key: string): string | null {
  if (typeof body !== 'object' || body === null) return null
  const value = (body as Record<string, unknown>)[key]
  return typeof value === 'string' ? value : null
}
