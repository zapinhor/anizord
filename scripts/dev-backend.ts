import { betterAuth } from 'better-auth'
import { memoryAdapter } from 'better-auth/adapters/memory'
import { toNodeHandler } from 'better-auth/node'
import { jwt } from 'better-auth/plugins'
import { spawn } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { greet, seedNeighbours } from './lib/dev-neighbours'
import { LocalDb } from './lib/local-db'

/**
 * Login e banco locais, em memória, com as mesmas migrations da Neon.
 * Só para desenvolver e testar: atende apenas em localhost e some ao fechar.
 */
const PORT = 4600
const SITE = 'http://localhost:3000'
const BASE = `http://localhost:${PORT}`

const db = await LocalDb.create()
const neighbours = await seedNeighbours(db)
const auth = betterAuth({
  baseURL: BASE,
  basePath: '/auth',
  secret: randomBytes(32).toString('hex'),
  trustedOrigins: [SITE],
  database: memoryAdapter({ user: [], session: [], account: [], verification: [], jwks: [] }),
  emailAndPassword: { enabled: true },
  advanced: { database: { generateId: () => randomUUID() } },
  plugins: [jwt()],
  telemetry: { enabled: false },
})
const authHandler = toNodeHandler(auth)

async function readBody(request: IncomingMessage): Promise<string> {
  let body = ''
  for await (const chunk of request) body += String(chunk)
  return body
}

function send(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body))
}

async function handleRpc(request: IncomingMessage, response: ServerResponse, name: string): Promise<void> {
  const token = request.headers.authorization?.replace(/^Bearer /, '') ?? ''
  const { payload } = await auth.api.verifyJWT({ body: { token } })
  if (!payload?.sub) return send(response, 401, { message: 'JWT inválido' })
  try {
    const args = JSON.parse((await readBody(request)) || '{}') as Record<string, unknown>
    const result = await db.rpc(payload.sub, name, args)
    if (name === 'start_game') await greet(db, neighbours, payload.sub, String(args.p_name))
    send(response, 200, result)
  } catch (error) {
    const { code, message } = error as { code?: string; message?: string }
    send(response, code === '42501' ? 403 : 400, { code: code ?? 'XX000', message: message ?? 'erro' })
  }
}

const server = createServer((request, response) => {
  response.setHeader('Access-Control-Allow-Origin', SITE)
  response.setHeader('Access-Control-Allow-Credentials', 'true')
  response.setHeader('Access-Control-Allow-Headers', 'content-type, authorization')
  if (request.method === 'OPTIONS') return void response.writeHead(204).end()
  const path = new URL(request.url ?? '/', BASE).pathname
  const fn = /^\/rest\/v1\/rpc\/([a-z_]+)$/.exec(path)?.[1]
  if (fn && request.method === 'POST') {
    handleRpc(request, response, fn).catch(() => send(response, 500, { message: 'erro' }))
  } else if (path.startsWith('/auth/')) {
    void authHandler(request, response)
  } else {
    send(response, 404, { message: 'não existe' })
  }
})
server.listen(PORT, 'localhost', () => console.log(`Login e banco locais em ${BASE}`))

const site = spawn('npx', ['next', 'dev', '--port', '3000'], {
  stdio: 'inherit',
  shell: true,
  env: { ...process.env, NEXT_PUBLIC_AUTH_URL: `${BASE}/auth`, NEXT_PUBLIC_DATA_URL: `${BASE}/rest/v1` },
})
site.on('exit', (code) => process.exit(code ?? 0))
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => site.kill(signal))
