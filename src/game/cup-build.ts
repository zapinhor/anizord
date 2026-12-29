import type { CupRival } from '@/data/cup'
import { randomBuild } from './random-build'
import { createRng } from './rng'
import type { RobotBuild } from './robot'

/** Robô de um rival do campeonato. A mesma semente monta sempre o mesmo. */
export const cupBuild = ({ name, seed, level }: CupRival): RobotBuild => randomBuild(createRng(seed), name.pt, level)
