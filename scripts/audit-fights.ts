import { readFile } from 'node:fs/promises'
import { checkFight, type Verdict } from './lib/check-fight'

/**
 * Refaz as lutas guardadas e lista as vitórias que não batem.
 * Entrada: um arquivo com uma luta em JSON por linha, gerado por db/lutas.sql.
 */
const file = process.argv[2]
if (!file) {
  console.error('Uso: npm run db:audit -- <arquivo gerado por db/lutas.sql>')
  process.exit(1)
}
const lines = (await readFile(file, 'utf8')).split(/\r?\n/).filter((line) => line.startsWith('{'))
const totals = new Map<Verdict, number>()
for (const line of lines) {
  const row = JSON.parse(line) as Record<string, unknown>
  const verdict = checkFight(row)
  totals.set(verdict, (totals.get(verdict) ?? 0) + 1)
  if (verdict === 'falsa' || verdict === 'robo-invalido') console.log(`${verdict}: ${row.guess ? 'palpite' : 'luta'} ${String(row.id)}, jogador ${String(row.player_name)}, ${String(row.created_at)}`)
}
console.log(`${lines.length} lutas lidas. ${[...totals].map(([verdict, count]) => `${verdict}: ${count}`).join(', ')}`)
if (totals.get('falsa')) process.exitCode = 1
