import { AUTH_URL, field, GameError, request, type Reply } from './request'

/** Parâmetro que a Neon põe na volta do Google, para trocar pela sessão. */
const VERIFIER = 'neon_auth_session_verifier'
/** Renova o crachá um pouco antes de vencer. */
const MARGIN_MS = 30_000

let cached: { readonly token: string; readonly expiresAt: number } | null = null
let pending: Promise<string> | null = null

const ERROR_CODES: Readonly<Record<string, string>> = {
  INVALID_EMAIL_OR_PASSWORD: 'login-errado',
  INVALID_EMAIL: 'email-invalido',
  USER_ALREADY_EXISTS: 'email-usado',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'email-usado',
  PASSWORD_TOO_SHORT: 'senha-curta',
  PASSWORD_TOO_LONG: 'senha-longa',
  VALIDATION_ERROR: 'dados-invalidos',
}

async function call(path: string, body?: Readonly<Record<string, unknown>>): Promise<Reply> {
  if (!AUTH_URL) throw new GameError('contas-desligadas')
  const reply = await request(`${AUTH_URL}${path}`, {
    method: body ? 'POST' : 'GET',
    credentials: 'include',
    ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  })
  if (reply.status === 429) throw new GameError('muitas-tentativas')
  if (reply.status >= 500) throw new GameError('sem-conexao')
  if (body && reply.status >= 400) throw new GameError(ERROR_CODES[field(reply.body, 'code') ?? ''] ?? 'login-falhou')
  return reply
}

/** Validade do crachá, em milissegundos. Serve só para saber quando renovar. */
export function expiryOf(token: string): number {
  try {
    const payload = token.split('.')[1] ?? ''
    const { exp } = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: unknown }
    return typeof exp === 'number' ? exp * 1000 : 0
  } catch {
    return 0
  }
}

/** Há alguém logado? Na volta do Google, troca o código do endereço pela sessão. */
export async function hasSession(): Promise<boolean> {
  const url = new URL(window.location.href)
  const verifier = url.searchParams.get(VERIFIER)
  const query = verifier ? `?${VERIFIER}=${encodeURIComponent(verifier)}` : ''
  const { status, body } = await call(`/get-session${query}`)
  if (verifier) {
    url.searchParams.delete(VERIFIER)
    window.history.replaceState(window.history.state, '', url)
  }
  return status === 200 && typeof body === 'object' && body !== null && 'user' in body
}

async function fetchToken(): Promise<string> {
  const { body } = await call('/token')
  const token = field(body, 'token')
  if (!token) throw new GameError('sem-login')
  cached = { token, expiresAt: expiryOf(token) }
  return token
}

export async function getToken(): Promise<string> {
  if (cached && cached.expiresAt - MARGIN_MS > Date.now()) return cached.token
  pending ??= fetchToken().finally(() => {
    pending = null
  })
  return pending
}

export function forgetToken(): void {
  cached = null
}

/** O login deu certo, mas o navegador pode ter barrado o cookie de outro site. */
async function confirmSession(): Promise<void> {
  forgetToken()
  try {
    await getToken()
  } catch (error) {
    throw error instanceof GameError && error.code === 'sem-login' ? new GameError('cookie-bloqueado') : error
  }
}

export async function signIn(email: string, password: string): Promise<void> {
  await call('/sign-in/email', { email, password })
  await confirmSession()
}

export async function signUp(email: string, password: string): Promise<void> {
  // O nome público é escolhido depois, dentro do jogo. O e-mail nunca aparece para outros.
  await call('/sign-up/email', { email, password, name: 'Piloto' })
  await confirmSession()
}

/** Leva para a página do Google. A volta cai em `callbackURL`. */
export async function signInWithGoogle(callbackURL: string): Promise<void> {
  const { body } = await call('/sign-in/social', { provider: 'google', callbackURL })
  const url = field(body, 'url')
  if (!url?.startsWith('https://')) throw new GameError('login-falhou')
  window.location.assign(url)
}

export async function signOut(): Promise<void> {
  forgetToken()
  await call('/sign-out', {})
}
