export const SIZE = 4200
export const ISO = .74
export type Point = { x: number; y: number }
export const point = (x: number, y: number) => ({ x, y })
export const distance = (a: Point, b: Point) => Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2)
export const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const direction = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x)
export const offset = (a: Point, angle: number, amount: number) => point(a.x + Math.cos(angle) * amount, a.y + Math.sin(angle) * amount)
export const mirrored = (p: Point) => point(SIZE - p.x, SIZE - p.y)
export const bases = [point(480, 3720), point(3720, 480)]

// Lane distances are measured from the blue crystal. Returning units rejoin the nearest segment.
export class Lane {
  readonly points: Point[]
  readonly lengths: number[] = [0]
  readonly length: number

  constructor(points: Point[]) {
    this.points = points
    for (let i = 1; i < points.length; i++) {
      this.lengths[i] = this.lengths[i - 1] + distance(points[i], points[i - 1])
    }
    this.length = this.lengths[points.length - 1]
  }

  at(distanceAlong: number, side = 0) {
    const n = clamp(distanceAlong, 0, this.length)
    let k = 1
    while (this.lengths[k] < n) k++
    const a = this.points[k - 1], b = this.points[k]
    const d = this.lengths[k] - this.lengths[k - 1]
    const t = (n - this.lengths[k - 1]) / d
    return point(lerp(a.x, b.x, t) - (b.y - a.y) * side / d, lerp(a.y, b.y, t) + (b.x - a.x) * side / d)
  }

  progress(p: Point) {
    let nearest = Infinity, value = 0
    for (let i = 1; i < this.points.length; i++) {
      const a = this.points[i - 1], b = this.points[i]
      const d = this.lengths[i] - this.lengths[i - 1]
      const dx = b.x - a.x, dy = b.y - a.y
      const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (d * d), 0, 1)
      const dsq = (a.x + dx * t - p.x) ** 2 + (a.y + dy * t - p.y) ** 2
      if (dsq < nearest) { value = this.lengths[i - 1] + d * t; nearest = dsq }
    }
    return value
  }
}

const top = [bases[0], point(480, 950), point(520, 720), point(600, 600), point(720, 520), point(950, 480), bases[1]]
export const lanes = [new Lane(top), new Lane(bases), new Lane(top.map(p => point(SIZE - p.y, SIZE - p.x)))]
export const turretFractions = [.193, .35]
export const camps = [point(1080, 2300), point(1900, 3120), point(3120, 1900), point(2300, 1080), point(2940, 2940), point(1260, 1260)]
export const bossIndex = camps.length - 1
const patches = [[722,1540], [720,2790], [1380,1910], [1530,2280], [1920,2670], [2440,3050], [809,991], [1690,1840], [1450,3480], [2850,3490]]
export const brush = patches.flatMap(([x, y]) => [point(x,y), point(SIZE-x,SIZE-y)])
export const inBrush = (p: Point) => brush.some(b => (p.x - b.x) ** 2 + (p.y - b.y) ** 2 < 113 ** 2)

export function seeded(seed: number) {
  let k = seed >>> 0
  return () => { k = (Math.imul(k, 1664525) + 1013904223) >>> 0; return k / 4294967296 }
}

export type Prop = Point & { sprite: number; size: number; flip: boolean }

function scenery() {
  const props: Prop[] = []
  const random = seeded(611)
  const add = (x: number, y: number, sprite: number, size: number) => props.push({ x, y, sprite, size, flip: random() > .5 })
  const trees = [31, 32, 36, 35, 39, 32]
  for (let i = -180; i < SIZE + 330; i += 118) {
    for (let j = 0; j < 8; j++) {
      const v = i + random() * 82
      const u = (j >= 4 ? 159 : -46) + random() * 112
      const x = j % 2 ? u : v, y = j % 2 ? v : u
      const sprite = trees[Math.floor(random() * trees.length)]
      const size = (165 + random() * 145) * (v < 715 || v > SIZE-715 ? .77 : 1)
      if (j % 4 < 2) add(x, y, sprite, size)
      else add(SIZE - x, SIZE - y, sprite, size)
    }
  }
  const groups = [
    [838, 3165, 33, 195], [928, 2920, 31, 196], [1175, 2710, 32, 198], [804, 2550, 36, 192],
    [1392, 2437, 33, 180], [848, 2070, 39, 210], [1150, 1990, 38, 158], [1010, 1640, 32, 197],
    [754, 1260, 33, 153], [1220, 892, 37, 148], [1520, 1400, 37, 113], [1360, 1570, 31, 158],
    [1573, 2015, 33, 150], [1515, 3212, 32, 250], [1170, 3455, 38, 198], [1820, 3430, 36, 240],
    [2125, 3335, 33, 162], [1770, 2900, 31, 198], [2112, 2890, 39, 226], [2260, 2670, 38, 185],
    [2260, 3490, 32, 165], [2620, 3300, 33, 198], [3100, 3290, 37, 140], [2730, 2770, 31, 140],
    [3270, 3520, 31, 124], [3390, 3270, 32, 195], [950, 965, 31, 163], [1730, 1515, 38, 157],
  ]
  for (const [gx, gy, sprite, size] of groups) {
    for (let j = 0; j < 2; j++) {
      const x = j ? SIZE - gx : gx, y = j ? SIZE - gy : gy
      add(x, y, sprite, size)
      for (let k = 0; k < 4; k++) {
        const angle = k * 1.6 + random() * .65
        const pt = offset({x,y}, angle, size * (.34 + random() * .4))
        add(pt.x, pt.y, k === 0 ? 31 : 35, size * (.29 + random() * .28))
      }
    }
  }
  for (const b of brush) {
    for (let j = 0; j < 5; j++) {
      const pt = offset(b, j * Math.PI * .4, 62)
      add(pt.x, pt.y, 34, 119 + random() * 28)
    }
    add(b.x, b.y, 34, 140)
  }
  return props.sort((a,b) => a.y - b.y)
}

const props = scenery()
export const backgroundProps = props.filter(p => Math.min(p.x, p.y, SIZE-p.x, SIZE-p.y) < 280)
export const fieldProps = props.filter(p => Math.min(p.x, p.y, SIZE-p.x, SIZE-p.y) >= 280)

// Use the footprint, not the canopy, for collision with large jungle landmarks.
export const walls = fieldProps.filter(p => p.size > 120 && p.sprite !== 34 && p.sprite !== 35)
  .map(p => ({ x:p.x, y:p.y, radius:p.size * (p.sprite === 31 || p.sprite === 38 ? .32 : .25) }))

export function clearLanding(p: Point) {
  const at = point(clamp(p.x,285,SIZE-285),clamp(p.y,285,SIZE-285))
  for (const wall of walls) {
    const r = wall.radius + 25
    const d = distance(at,wall)
    if (d >= r) continue
    const angle = direction(wall,at)
    at.x = wall.x + Math.cos(angle)*r
    at.y = wall.y + Math.sin(angle)*r
  }
  return at
}