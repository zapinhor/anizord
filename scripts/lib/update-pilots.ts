import { rename, rm, writeFile } from 'node:fs/promises'
import type { PilotRecord } from '../../src/data/pilot-record'
import { parseAniListResponse } from './parse-anilist'

/**
 * Busca, valida e só então troca o arquivo. A gravação passa por um temporário:
 * qualquer falha no caminho deixa o pilots.json anterior intacto.
 */
export async function updatePilotsFile(
  filePath: string,
  request: () => Promise<unknown>,
): Promise<PilotRecord[]> {
  const pilots = parseAniListResponse(await request())
  const tempPath = `${filePath}.tmp`
  try {
    await writeFile(tempPath, `${JSON.stringify(pilots, null, 2)}\n`, 'utf8')
    await rename(tempPath, filePath)
  } catch (error) {
    await rm(tempPath, { force: true })
    throw error
  }
  return pilots
}
