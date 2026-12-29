import type { ClassId } from './classes'
import type { GameText } from './text'

/** Bico: pilotos parados trabalham por alguns ciclos. Os números vão para o banco por "npm run db:catalog". */
export interface Job {
  readonly id: string
  readonly name: GameText
  readonly text: GameText
  /** Uma entrada por vaga. Null aceita qualquer poder. */
  readonly slots: readonly (ClassId | null)[]
  readonly cycles: number
  readonly coins: number
  readonly prize?: 'piloto' | 'peca'
}

export const JOBS: readonly Job[] = [
  {
    id: 'passear-cachorro',
    name: { pt: 'Passear com o cachorro-robô', en: 'Walk the robot dog' },
    text: { pt: 'Ele puxa. Pesa duas toneladas.', en: 'He pulls. He weighs two tons.' },
    slots: [null],
    cycles: 1,
    coins: 15,
  },
  {
    id: 'entregar-pastel',
    name: { pt: 'Entregar pastel', en: 'Deliver pastries' },
    text: { pt: 'Quente em 5 minutos ou o cliente chora.', en: 'Hot within 5 minutes or the customer cries.' },
    slots: ['velocidade', null],
    cycles: 1,
    coins: 40,
  },
  {
    id: 'segurar-elevador',
    name: { pt: 'Segurar o elevador do prédio', en: 'Hold up the building elevator' },
    text: { pt: 'O técnico vem na terça. Alguém precisa segurar até lá.', en: 'The repair crew comes on Tuesday. Someone has to hold it until then.' },
    slots: ['resistencia', null],
    cycles: 2,
    coins: 70,
  },
  {
    id: 'show-de-luzes',
    name: { pt: 'Show de luzes da padaria', en: 'Bakery light show' },
    text: { pt: 'A padaria faz 30 anos e quer laser de verdade.', en: 'The bakery turns 30 and wants real lasers.' },
    slots: ['laser', 'magia'],
    cycles: 2,
    coins: 95,
  },
  {
    id: 'plantao-no-posto',
    name: { pt: 'Plantão no postinho de robôs', en: 'Shift at the robot clinic' },
    text: { pt: 'Fila de torradeiras com febre.', en: 'A line of toasters with a fever.' },
    slots: ['cura', null, null],
    cycles: 3,
    coins: 60,
    prize: 'peca',
  },
  {
    id: 'espantar-pombos',
    name: { pt: 'Espantar os pombos da antena', en: 'Scare pigeons off the antenna' },
    text: { pt: 'Já tentaram conversar. Os pombos não assinaram nada.', en: 'They tried talking. The pigeons signed nothing.' },
    slots: ['maldicao', null],
    cycles: 3,
    coins: 40,
    prize: 'peca',
  },
  {
    id: 'mudanca-da-tia',
    name: { pt: 'Mudança da tia no 9º andar', en: "Auntie's move to the 9th floor" },
    text: { pt: 'Tem piano. Não tem elevador.', en: 'There is a piano. There is no elevator.' },
    slots: ['ataque', 'resistencia', null],
    cycles: 4,
    coins: 200,
  },
  {
    id: 'barraca-de-recrutamento',
    name: { pt: 'Barraca de recrutamento', en: 'Recruitment booth' },
    text: { pt: 'Cartaz torto, café grátis e uma vaga no robô.', en: 'Crooked sign, free coffee and one seat in the mecha.' },
    slots: ['caos', null, null],
    cycles: 6,
    coins: 0,
    prize: 'piloto',
  },
]

export const JOB_BY_ID: ReadonlyMap<string, Job> = new Map(JOBS.map((job) => [job.id, job]))

/** O pagamento segue o nível do piloto mais fraco. */
export const jobCoins = (job: Job, level: number) => Math.floor((job.coins * (3 * level + 1)) / 4)
