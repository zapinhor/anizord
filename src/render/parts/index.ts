import type { SetId } from '@/data/sets'
import type { SetArt } from '../frame'
import { campanario } from './campanario'
import { curinga } from './curinga'
import { espectro } from './espectro'
import { farol } from './farol'
import { guardiao } from './guardiao'
import { perfurador } from './perfurador'
import { relampago } from './relampago'
import { socorro } from './socorro'

export const SET_ART: Readonly<Record<SetId, SetArt>> = {
  guardiao,
  perfurador,
  relampago,
  farol,
  campanario,
  espectro,
  socorro,
  curinga,
}
