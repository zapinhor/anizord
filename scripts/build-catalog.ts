import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { ANIMES } from '../src/data/animes'
import { CANDIDATES } from '../src/data/candidates'
import { COSMETICS } from '../src/data/cosmetics'
import { CUP } from '../src/data/cup'
import { POSTS } from '../src/data/posts'
import { WHEEL } from '../src/data/wheel'
import { STICKER_IDS } from '../src/data/stickers'
import { BATTLE_VERSION, ENERGY } from '../src/data/balance'
import { AUCTION_HOURS, LEVELS, partIncome, pilotIncome, weaponIncome, RARITY_WEIGHT, RULES, EXTRA_CARDS, EXTRA_COUNT } from '../src/data/economy'
import { EDITION_IDS, EDITIONS } from '../src/data/editions'
import { JOBS } from '../src/data/jobs'
import { MEDALS } from '../src/data/medals'
import { OPPONENTS } from '../src/data/opponents'
import { PART_PACKS, partWeights } from '../src/data/packs'
import { BOOST_IDS, PERK_IDS, PERKS } from '../src/data/prestige'
import { PILOTS } from '../src/data/pilots'
import { RARITY_IDS } from '../src/data/rarities'
import { PART_REFS, parsePartRef } from '../src/data/sets'
import { LOAD, WEAPON_IDS, WEAPONS } from '../src/data/weapons'
import { cupBuild } from '../src/game/cup-build'
import { opponentBuild } from '../src/game/opponent-build'
import { toSnapshot } from '../src/game/snapshot'

const FILE = fileURLToPath(new URL('../db/catalog.sql', import.meta.url))

type Cell = string | number | boolean | null

const quote = (value: Cell) => (value === null ? 'null' : typeof value !== 'string' ? String(value) : `'${value.replaceAll("'", "''")}'`)
const rows = (lines: readonly (readonly Cell[])[]) =>
  lines.map((line) => `  (${line.map(quote).join(', ')})`).join(',\n')

function upsert(table: string, columns: readonly string[], keys: readonly string[], lines: readonly (readonly Cell[])[]): string {
  const rest = columns.filter((column) => !keys.includes(column))
  const update = rest.length > 0 ? `do update set ${rest.map((column) => `${column} = excluded.${column}`).join(', ')}` : 'do nothing'
  return `insert into ${table} (${columns.join(', ')}) values\n${rows(lines)}\non conflict (${keys.join(', ')}) ${update};`
}

/** SQL do catálogo: pilotos, peças, armas, rendas e regras vindos de src/data. */
export function catalogSql(): string {
  const income = LEVELS.flatMap((level) => [
    ...RARITY_IDS.map((rarity) => ['piloto', rarity, level, pilotIncome(rarity, level)] as const),
    ...RARITY_IDS.map((rarity) => ['arma', rarity, level, weaponIncome(rarity, level)] as const),
    ['peca', 'peca', level, partIncome(level)] as const,
  ])
  const parts = PART_REFS.map((ref) => {
    const parsed = parsePartRef(ref)
    if (!parsed) throw new Error(`Peça inválida: ${ref}`)
    return [ref, parsed.setId, parsed.slot] as const
  })
  return [
    '-- Gerado por "npm run db:catalog" a partir de src/data. Não edite à mão.',
    'begin;',
    upsert('game.rule', ['key', 'value'], ['key'], [
      ...Object.entries(RULES),
      ['energyBase', ENERGY.base],
      ['loadBase', LOAD.base],
      ['loadPerLevel', LOAD.perLevel],
      ['battleVersion', BATTLE_VERSION],
    ]),
    upsert('game.perk', ['id', 'step', 'combat'], ['id'], PERK_IDS.map((id) => [id, PERKS[id].step, BOOST_IDS.some((boost) => boost === id)])),
    upsert('game.anime', ['id', 'label'], ['id'], ANIMES.map(({ id, label }) => [id, label])),
    upsert(
      'game.pilot',
      ['id', 'anime_id', 'name', 'rarity', 'cost', 'torso_bonus', 'weight', 'class'],
      ['id'],
      PILOTS.map((pilot) => [
        pilot.id,
        pilot.animeId,
        pilot.name,
        pilot.rarity,
        pilot.cost,
        ENERGY.torsoBonus[pilot.rarity],
        RARITY_WEIGHT[pilot.rarity],
        pilot.classId,
      ]),
    ),
    `update game.pilot set active = id in (${PILOTS.map(({ id }) => id).join(', ')});`,
    upsert('game.part', ['ref', 'set_id', 'slot'], ['ref'], parts),
    upsert('game.part_pack', ['pack', 'ref', 'weight'], ['pack', 'ref'], PART_PACKS.flatMap((pack) => partWeights(pack).map(({ ref, weight }) => [pack.id, ref, weight] as const))),
    upsert('game.weapon', ['ref', 'mount', 'rarity', 'load', 'weight'], ['ref'], WEAPON_IDS.map((id) => {
      const { mount, rarity, weight } = WEAPONS[id]
      return [id, mount, rarity, weight, RARITY_WEIGHT[rarity]] as const
    })),
    `update game.weapon set active = ref in (${WEAPON_IDS.map(quote).join(', ')});`,
    upsert('game.income', ['kind', 'rarity', 'level', 'coins'], ['kind', 'rarity', 'level'], income),
    upsert('game.extra_count', ['count', 'percent'], ['count'], EXTRA_COUNT.map(({ count, percent }) => [count, percent])),
    upsert('game.edition', ['id', 'level', 'pilot_coins', 'part_coins'], ['id'], EDITION_IDS.map((id) => [id, EDITIONS[id].level, EDITIONS[id].pilotIncome, EDITIONS[id].partIncome])),
    upsert('game.extra_card', ['id', 'weight'], ['id'], EXTRA_CARDS.map(({ id, weight }) => [id, weight])),
    upsert('game.job', ['id', 'coins', 'cycles', 'prize', 'slots'], ['id'], JOBS.map(({ id, coins, cycles, prize, slots }) => [id, coins, cycles, prize ?? null, JSON.stringify(slots)])),
    upsert(
      'game.post',
      ['id', 'goal', 'prize_kind', 'prize_ref', 'prizes', 'slots', 'ends_at'],
      ['id'],
      POSTS.map(({ id, goal, prize, prizes, slots, endsAt }) => [id, goal, prize.kind, prize.pack, JSON.stringify(prizes), JSON.stringify(slots), endsAt ?? null]),
    ),
    upsert('game.wheel_prize', ['id', 'weight', 'kind', 'ref', 'amount'], ['id'], WHEEL.map(({ id, weight, prize }) => [id, weight, prize.kind, 'ref' in prize ? `${prize.ref.kind}:${prize.ref.pack}` : null, 'amount' in prize ? prize.amount : 1])),
    upsert('game.sticker', ['id'], ['id'], STICKER_IDS.map((id) => [id])),
    upsert('game.medal', ['id', 'stat', 'goal'], ['id'], MEDALS.map(({ id, stat, goal }) => [id, stat, goal])),
    upsert('game.cosmetic', ['id', 'kind', 'price'], ['id'], COSMETICS.map(({ id, kind, price }) => [id, kind, price])),
    upsert('game.candidate', ['id', 'anime_id', 'name'], ['id'], CANDIDATES.map(({ id, animeId, name }) => [id, animeId, name])),
    `update game.candidate set active = id in (${CANDIDATES.map(({ id }) => id).join(', ')});`,
    upsert('game.auction_hours', ['hours'], ['hours'], AUCTION_HOURS.map((hours) => [hours])),
    upsert(
      'game.npc',
      ['stage', 'name', 'trophies', 'robot'],
      ['stage'],
      OPPONENTS.map((opponent) => [
        opponent.stage,
        opponent.name.pt,
        opponent.trophies,
        JSON.stringify(toSnapshot(opponentBuild(opponent))),
      ]),
    ),
    upsert('game.cup_league', ['league', 'rounds', 'coins', 'prize'], ['league'], CUP.map(({ rivals, coins, prize }, index) => [index + 1, rivals.length, coins, JSON.stringify(prize)])),
    upsert('game.cup_robot', ['league', 'round', 'robot'], ['league', 'round'], CUP.flatMap(({ rivals }, index) => rivals.map((rival, round) => [index + 1, round + 1, JSON.stringify(toSnapshot(cupBuild(rival)))] as const))),
    'commit;',
    '',
  ].join('\n\n')
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const sql = catalogSql()
  const before = await readFile(FILE, 'utf8').catch(() => '')
  await writeFile(FILE, sql)
  console.log(before === sql ? 'Catálogo já estava em dia.' : `Catálogo gravado em ${FILE}`)
}
