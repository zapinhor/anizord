import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { CLASSES, DEFAULT_CLASS, classOf, hasClass } from '../src/data/classes'
import { RARITIES, rarityForRank } from '../src/data/rarities'
import { requestAniList } from './lib/request-anilist'
import { updatePilotsFile } from './lib/update-pilots'

const PILOTS_FILE = fileURLToPath(new URL('../src/data/pilots.json', import.meta.url))

async function main(): Promise<void> {
  const pilots = await updatePilotsFile(PILOTS_FILE, () => requestAniList())

  console.table(
    pilots.map((pilot, index) => {
      const rarity = RARITIES[rarityForRank(index + 1)]
      return {
        posição: index + 1,
        nome: pilot.name,
        anime: pilot.animeName,
        favoritos: pilot.favourites,
        raridade: rarity.label,
        custo: rarity.cost,
        classe: CLASSES[classOf(pilot.id)].label,
      }
    }),
  )
  console.log(`${pilots.length} pilotos gravados em src/data/pilots.json`)

  for (const pilot of pilots.filter(({ id }) => !hasClass(id))) {
    console.warn(
      `AVISO: ${pilot.name} (${pilot.id}) não tem classe e ficou como ${CLASSES[DEFAULT_CLASS].label}. ` +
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
