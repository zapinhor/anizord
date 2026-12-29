import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { CLASSES, DEFAULT_CLASS, hasClass } from '../src/data/classes'
import { buildPilots } from '../src/data/pilots'
import { RARITIES } from '../src/data/rarities'
import { requestAniList } from './lib/request-anilist'
import { updatePilotsFile } from './lib/update-pilots'

const PILOTS_FILE = fileURLToPath(new URL('../src/data/pilots.json', import.meta.url))

async function main(): Promise<void> {
  const pilots = await updatePilotsFile(PILOTS_FILE, () => requestAniList())

  console.table(
    buildPilots(pilots).map((pilot) => {
      const rarity = RARITIES[pilot.rarity]
      return {
        posição: pilot.rank,
        nome: pilot.name,
        anime: pilot.animeName,
        favoritos: pilot.favourites,
        raridade: rarity.label.pt,
        custo: rarity.cost,
        classe: CLASSES[pilot.classId].label.pt,
      }
    }),
  )
  console.log(`${pilots.length} pilotos gravados em src/data/pilots.json`)

  for (const pilot of pilots.filter(({ id }) => !hasClass(id))) {
    console.warn(
      `AVISO: ${pilot.name} (${pilot.id}) não tem classe e ficou como ${CLASSES[DEFAULT_CLASS].label.pt}. ` +
        'Classifique em src/data/classes.ts.',
    )
  }
}

main().catch((error: unknown) => {
  const reason = error instanceof Error ? error.message : String(error)
  console.error(`Falha ao atualizar os pilotos: ${reason}`)
  console.error(
    existsSync(PILOTS_FILE)
      ? 'O pilots.json anterior foi mantido.'
      : 'Ainda não existe um pilots.json: rode de novo quando o AniList responder.',
  )
  process.exitCode = 1
})
