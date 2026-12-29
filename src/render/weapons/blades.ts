import { disc } from '../geometry'
import { CREAM, ENERGY, INK, IVORY, METAL, PLATE, STEEL } from '../palette'
import { gear, rod, type WeaponArt } from './types'

/** Armas de mão que batem, furam ou seguram. */
export const BLADES = {
  espada: {
    rest: -46,
    muzzle: [240, 0],
    layers: [{ move: 'bate', draw: (pen, { near }) => {
      pen.plate(METAL, rod(-44, 34, 10), { hatch: 0, dots: 0 })
      pen.plate(IVORY, '44,-20 206,-24 264,2 206,18 44,18', { hatch: 6, dots: 0.3 }).stroke(STEEL, 62, -2, 204, -4, 7)
      pen.plate(near, '26,-46 48,-52 58,-30 58,30 48,50 26,44', { hatch: 3, dots: 0 }).nick(34, -34)
      pen.path(INK, disc(-46, 0, 16)).path(near.base, disc(-46, 0, 9))
    } }],
  },
  marreta: {
    rest: -52,
    muzzle: [200, 0],
    layers: [{ move: 'bate', draw: (pen, { near }) => {
      pen.plate(PLATE, rod(-50, 190, 11), { hatch: 0, dots: 0 }).plate(METAL, rod(-36, 36, 14), { hatch: 3, dots: 0 })
      pen.plate(METAL, '162,-88 238,-88 244,-60 156,-60', { hatch: 0 }).plate(METAL, '156,60 244,60 238,90 162,90', { hatch: 4 })
      pen.plate(near, '150,-66 250,-66 256,-54 256,54 250,66 150,66 144,54 144,-54', { hatch: 7 })
      pen.slit(172, 0, 228, 0, 9).rivet(162, -46).rivet(238, -46).rivet(162, 48)
    } }],
  },
  machado: {
    rest: -56,
    muzzle: [190, 40],
    layers: [{ move: 'bate', draw: (pen, { near }) => {
      pen.plate(PLATE, rod(-50, 216, 10), { hatch: 0, dots: 0 }).plate(METAL, rod(-34, 30, 13), { hatch: 3, dots: 0 })
      pen.plate(IVORY, '96,58 106,104 172,128 238,104 246,58', { hatch: 0, dots: 0.4 })
      pen.plate(near, '142,-26 200,-26 206,14 238,76 172,96 104,76 136,14', { hatch: 6 })
      pen.plate(METAL, '146,-58 196,-46 200,-24 142,-24', { hatch: 0 }).slit(152, 38, 192, 38, 8, near.light)
    } }],
  },
  lanca: {
    muzzle: [286, 0],
    layers: [{ move: 'estoca', draw: (pen, { near }) => {
      pen.plate(PLATE, rod(-120, 212, 9), { hatch: 0, dots: 0 }).plate(METAL, rod(-30, 34, 13), { hatch: 3, dots: 0 })
      pen.plate(near, '66,-9 178,-34 196,-9 196,9 178,34 66,9', { hatch: 5 }).stroke(CREAM, 96, 0, 176, 0, 5)
      pen.plate(IVORY, '196,-22 292,0 196,22 210,0', { hatch: 0, dots: 0.3 })
    } }],
  },
  broca: {
    muzzle: [230, 0],
    layers: [
      { move: 'fura', draw: (pen) => {
        pen.plate(PLATE, '96,-52 124,-54 238,-4 238,4 124,54 96,52', { hatch: 5 })
        pen.stroke(INK, 116, -50, 136, 46, 7).stroke(INK, 146, -42, 164, 34, 7).stroke(INK, 176, -28, 190, 22, 6).stroke(INK, 204, -17, 212, 12, 5)
      } },
      { move: 'fixa', draw: (pen, { near }) => {
        pen.plate(near, '14,-44 78,-56 104,-46 104,46 78,56 14,44', { hatch: 5 }).plate(METAL, '86,-60 106,-60 106,60 86,60', { hatch: 0 })
        pen.slit(34, -14, 66, -14, 7).slit(34, 6, 66, 6, 7)
      } },
    ],
  },
  serra: {
    muzzle: [200, 0],
    layers: [
      { move: 'fixa', draw: (pen, { near }) => {
        pen.plate(METAL, '-10,-20 150,-14 150,14 -10,20', { hatch: 3 }).plate(near, '10,-34 74,-38 92,-20 92,20 74,38 10,34', { hatch: 4 })
      } },
      { move: 'gira', pivot: [158, 0], draw: (pen) => {
        pen.plate(IVORY, gear(158, 0, 78, 14), { hatch: 5, dots: 0.4 }).stroke(STEEL, 122, -30, 194, 30, 6).stroke(STEEL, 190, -32, 126, 32, 6)
        pen.joint(158, 0, 24)
      } },
      { move: 'fixa', draw: (pen, { near }) => pen.plate(near, '84,-70 128,-92 176,-90 170,-66 134,-62 112,-40 92,-36', { hatch: 3 }) },
    ],
  },
  mangual: {
    muzzle: [200, 0],
    layers: [
      { move: 'volta', pivot: [40, 0], draw: (pen, { near }) => {
        for (const x of [66, 92, 118]) pen.path(INK, disc(x, 0, 15)).path(STEEL, disc(x, 0, 10)).path(INK, disc(x, 0, 4))
        pen.plate(IVORY, gear(176, 0, 70, 9, 0.42), { hatch: 0, dots: 0 })
        pen.path(INK, disc(176, 0, 47)).path(near.base, disc(176, 0, 41)).path(near.light, disc(166, -12, 18)).path(near.shade, disc(188, 18, 12))
      } },
      { move: 'fixa', draw: (pen, { near }) => pen.plate(METAL, rod(-46, 44, 12), { hatch: 4, dots: 0 }).plate(near, '22,-22 54,-22 58,22 22,22', { hatch: 2 }).joint(40, 0, 19) },
    ],
  },
  garra: {
    muzzle: [190, 0],
    layers: [{ move: 'estoca', draw: (pen, { near }) => {
      pen.plate(PLATE, rod(-40, 112, 17), { hatch: 4 }).stroke(INK, 14, 0, 96, 0, 6)
      pen.plate(IVORY, '118,-26 164,-86 214,-70 236,-24 204,-44 176,-40 148,-8', { hatch: 3 })
      pen.plate(IVORY, '118,26 164,86 214,70 236,24 204,44 176,40 148,8', { hatch: 3 })
      pen.plate(near, '92,-46 136,-50 156,-24 156,24 136,50 92,46', { hatch: 5 }).joint(122, 0, 22)
    } }],
  },
  chicote: {
    rest: -30,
    muzzle: [270, -10],
    layers: [{ move: 'bate', draw: (pen, { near }) => {
      const cable = 'M40 0Q100 -70 150 -14Q192 34 236 -8Q262 -34 296 -20'
      pen.line(INK, cable, 24).line(near.base, cable, 14).line(ENERGY.light, cable, 5)
      for (const [x, y] of [[92, -34], [150, -14], [206, 10]] as const) pen.path(INK, disc(x, y, 14)).path(STEEL, disc(x, y, 8))
      pen.plate(IVORY, '284,-38 330,-16 286,0', { hatch: 0, dots: 0 })
      pen.plate(METAL, rod(-46, 34, 13), { hatch: 4, dots: 0 }).plate(near, '24,-24 50,-20 50,20 24,24', { hatch: 2 })
    } }],
  },
  laminaPlasma: {
    rest: -44,
    muzzle: [250, 0],
    layers: [{ move: 'bate', draw: (pen, { near }) => {
      pen.path(INK, 'M52 -28L232 -28L284 0L232 28L52 28Z').path(ENERGY.base, 'M58 -20L230 -20L268 0L230 20L58 20Z').path(ENERGY.light, 'M58 -12L228 -12L250 0L228 12L58 12Z').path('#FFFFFF', 'M58 -5L216 -5L226 0L216 5L58 5Z')
      pen.plate(METAL, rod(-52, 34, 13), { hatch: 4, dots: 0 })
      pen.plate(near, '24,-46 44,-38 66,-42 62,0 66,42 44,38 24,46', { hatch: 4 }).core(38, 0, 17)
    } }],
  },
  escudo: {
    muzzle: [90, 0],
    layers: [{ move: 'fixa', draw: (pen, { near }) => {
      pen.plate(METAL, rod(-14, 60, 17), { hatch: 0 })
      pen.plate(PLATE, '34,-136 92,-152 130,-84 136,0 130,84 92,152 34,136', { hatch: 5, dots: 0 })
      pen.plate(near, '46,-116 84,-126 112,-74 118,0 112,74 84,126 46,116', { hatch: 7 })
      pen.plate(IVORY, '58,-34 92,-34 104,0 92,34 58,34', { hatch: 2, w: 7 }).rivet(64, -92).rivet(64, 94).decal(60, -76, 18)
    } }],
  },
  escudoEspinho: {
    muzzle: [110, 0],
    layers: [{ move: 'fixa', draw: (pen, { near }) => {
      pen.plate(METAL, rod(-14, 60, 17), { hatch: 0 })
      for (const y of [-96, -34, 34, 96]) pen.plate(IVORY, `104,${y - 19} 176,${y} 104,${y + 19}`, { hatch: 0, dots: 0.3, w: 7 })
      pen.plate(near, '34,-140 96,-144 126,-92 130,0 126,92 96,144 34,140', { hatch: 7 })
      pen.plate(METAL, '52,-106 88,-110 102,-70 102,70 88,110 52,106', { hatch: 5 }).slit(76, -62, 76, 62, 9, near.light)
    } }],
  },
} as const satisfies Readonly<Record<string, WeaponArt>>
