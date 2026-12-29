import type { KitId } from './kits'
import type { PackRef } from './packs'
import type { GameText } from './text'

export interface CupRival {
  readonly name: GameText
  /** O robô sai desta semente (src/game/cup-build.ts). As sementes foram escolhidas pela força medida. */
  readonly seed: number
  readonly level: number
}

/** O que cai na conta de quem passa de liga: pacotes fechados, kits ou coringas. */
export type CupPrize = (PackRef | { readonly kind: 'kit'; readonly pack: KitId } | { readonly kind: 'coringa'; readonly pack: 'coringa' }) & { readonly count: number }

export interface CupLeague {
  readonly name: GameText
  /** Moedas por vitória. */
  readonly coins: number
  readonly prize: readonly CupPrize[]
  /** Um rival por luta, do mais fraco ao mais forte. */
  readonly rivals: readonly CupRival[]
}

/** Campeonato: as lutas vêm emendadas até perder, e vencer todas da liga promove na hora. */
export const CUP: readonly CupLeague[] = [
  {
    name: { pt: 'Liga da Garagem', en: 'Garage League' },
    coins: 10,
    prize: [{ kind: 'arma', pack: 'geral', count: 1 }, { kind: 'kit', pack: 'casco', count: 1 }],
    rivals: [
      { name: { pt: 'Rodinha Solta', en: 'Loose Caster' }, seed: 2, level: 1 },
      { name: { pt: 'Marmita Turbo', en: 'Turbo Lunchbox' }, seed: 45, level: 1 },
      { name: { pt: 'Dona Fita Isolante', en: 'Madam Duct Tape' }, seed: 84, level: 1 },
    ],
  },
  {
    name: { pt: 'Liga do Bairro', en: 'Neighborhood League' },
    coins: 18,
    prize: [{ kind: 'arma', pack: 'geral', count: 1 }, { kind: 'piloto', pack: 'geral', count: 1 }, { kind: 'kit', pack: 'ataque', count: 1 }],
    rivals: [
      { name: { pt: 'Portão Eletrônico', en: 'Garage Door' }, seed: 112, level: 1 },
      { name: { pt: 'Liquidificador 3000', en: 'Blender 3000' }, seed: 114, level: 2 },
      { name: { pt: 'Síndico Blindado', en: 'Armored Landlord' }, seed: 143, level: 2 },
      { name: { pt: 'Buzina Humana', en: 'Human Horn' }, seed: 176, level: 2 },
    ],
  },
  {
    name: { pt: 'Liga do Ginásio', en: 'Gymnasium League' },
    coins: 28,
    prize: [{ kind: 'arma', pack: 'geral', count: 2 }, { kind: 'piloto', pack: 'geral', count: 2 }, { kind: 'kit', pack: 'energia', count: 2 }],
    rivals: [
      { name: { pt: 'Chuveiro Queimado', en: 'Burnt Shower' }, seed: 198, level: 2 },
      { name: { pt: 'Professor Parafuso', en: 'Professor Bolt' }, seed: 231, level: 3 },
      { name: { pt: 'Meia sem Par', en: 'Odd Sock' }, seed: 261, level: 3 },
      { name: { pt: 'Trator de Salto Alto', en: 'High-Heeled Tractor' }, seed: 282, level: 3 },
      { name: { pt: 'Boleto Vencido', en: 'Overdue Bill' }, seed: 336, level: 3 },
    ],
  },
  {
    name: { pt: 'Liga do Estádio', en: 'Stadium League' },
    coins: 40,
    prize: [{ kind: 'arma', pack: 'geral', count: 2 }, { kind: 'piloto', pack: 'geral', count: 3 }, { kind: 'kit', pack: 'casco', count: 2 }],
    rivals: [
      { name: { pt: 'Reunião que Era E-mail', en: 'Could Have Been an Email' }, seed: 356, level: 3 },
      { name: { pt: 'Trator de Bolso', en: 'Pocket Bulldozer' }, seed: 375, level: 3 },
      { name: { pt: 'Impressora Sem Tinta', en: 'Printer Out of Ink' }, seed: 405, level: 4 },
      { name: { pt: 'Senha Expirada', en: 'Expired Password' }, seed: 440, level: 4 },
      { name: { pt: 'Vovó Motosserra', en: 'Granny Chainsaw' }, seed: 450, level: 4 },
      { name: { pt: 'Tela Azul', en: 'Blue Screen' }, seed: 484, level: 4 },
    ],
  },
  {
    name: { pt: 'Liga da Órbita', en: 'Orbit League' },
    coins: 60,
    prize: [{ kind: 'arma', pack: 'geral', count: 3 }, { kind: 'piloto', pack: 'geral', count: 4 }, { kind: 'kit', pack: 'ataque', count: 3 }, { kind: 'coringa', pack: 'coringa', count: 1 }],
    rivals: [
      { name: { pt: 'Satélite Aposentado', en: 'Retired Satellite' }, seed: 512, level: 4 },
      { name: { pt: 'Cometa Atrasado', en: 'Late Comet' }, seed: 548, level: 4 },
      { name: { pt: 'Eclipse de Bolso', en: 'Pocket Eclipse' }, seed: 572, level: 5 },
      { name: { pt: 'Gravidade Zero', en: 'Zero Gravity' }, seed: 615, level: 5 },
      { name: { pt: 'Buraco Negro Tímido', en: 'Shy Black Hole' }, seed: 627, level: 5 },
      { name: { pt: 'Lixo Espacial', en: 'Space Junk' }, seed: 647, level: 5 },
      { name: { pt: 'Fim do Mês', en: 'End of the Month' }, seed: 690, level: 5 },
    ],
  },
]

export const leagueOf = (league: number): CupLeague | undefined => CUP[league - 1]
