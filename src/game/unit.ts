import { heroes, items, type Team } from './data'
import { bases, bossIndex, camps, lanes, mirrored, point, type Point } from './map'

export type Kind = 'hero' | 'melee' | 'gunner' | 'turret' | 'core' | 'beast' | 'boss'

export class Unit {
  kind: Kind
  team: number
  x: number
  y: number
  home: Point
  face: number
  sprite = 0
  size = 95
  radius = 29
  heroId = -1
  lane = 1
  side = 0
  name = ''
  hp = 0
  maxHp = 0
  mana = 0
  maxMana = 0
  attack = 0
  armor = 0
  magic = 0
  speed = 0
  range = 0
  delay = 1
  leech = 0
  cdRate = 1
  level = 1
  xp = 0
  gold = 0
  income = 0
  items: number[] = []
  attackTimer = 0
  cds = [0, 0, 0, 0]
  respawn = 0
  shield = 0
  shieldTime = 0
  slow = 0
  stun = 0
  haste = 0
  invisible = 0
  hidden = false
  revealed = 0
  regen = 0
  regenCd = 0
  recall = 0
  buff = 0
  invulnerable = 0
  lastHurt = -999
  hitBy = new Map<Unit, number>()
  kills = 0
  deaths = 0
  assists = 0
  creeps = 0
  turrets = 0
  bosses = 0
  damage = 0
  flash = 0
  swing = 0
  walking = false
  stride = 0
  target: Unit | null = null
  way: Point | null = null
  retreat = false
  think = 0
  shopTimer = 0
  huntUntil = 0
  modifier = 1
  skillDelay = 0

  constructor(kind: Kind, team: number, pos: Point) {
    this.kind = kind
    this.team = team
    this.home = { ...pos }
    this.x = pos.x
    this.y = pos.y
    this.face = team === 0 ? -Math.PI / 4 : Math.PI * .75
  }

  get alive() { return this.hp > 0 }
  get hero() { return this.kind === 'hero' }
  get structure() { return this.kind === 'turret' || this.kind === 'core' }
  get soldier() { return this.kind === 'melee' || this.kind === 'gunner' }
  get forward() { return this.team === 0 ? 1 : -1 }
  get damageScale() { return this.modifier * (this.buff > 0 ? 1.35 : 1) }
  get interval() { return this.delay * (this.haste > 0 ? .64 : 1) }
  get velocity() { return this.speed * (this.slow > 0 ? .55 : 1) * (this.haste > 0 ? 1.3 : 1) }

  get ready() { return this.alive && this.stun <= 0 && this.recall <= 0 }

  addGold(value: number) {
    this.gold += value
    this.income += value
  }

  updateStats() {
    const h = heroes[this.heroId]
    const rank = this.level - 1
    const old = this.maxHp, oldMp = this.maxMana
    this.maxHp = Math.round(h.hp * (1 + rank * .065))
    this.maxMana = h.mana + rank * 24
    this.attack = Math.round(h.attack * (1 + rank * .057))
    this.speed = h.speed
    this.armor = h.armor + rank * 2
    this.magic = 0
    this.leech = 0
    this.cdRate = 1
    let bonusRate = rank * .022
    for (const i of this.items) {
      const item = items[i]
      this.attack += item.attack || 0
      this.armor += item.armor || 0
      this.magic += item.magic || 0
      this.maxHp += item.hp || 0
      this.maxMana += item.mana || 0
      this.speed += item.speed || 0
      this.leech += item.leech || 0
      bonusRate += item.rate || 0
      this.cdRate -= item.cd || 0
    }
    this.delay = h.delay / (1 + bonusRate)
    this.cdRate = Math.max(.55, this.cdRate)
    if (!old || this.alive) this.hp = Math.min(this.maxHp, this.hp + Math.max(0, this.maxHp - old))
    this.mana = Math.min(this.maxMana, this.mana + Math.max(0, this.maxMana - oldMp))
  }

  heal(hp: number, mana = 0) {
    if (!this.alive) return
    this.hp = Math.min(this.maxHp, this.hp + hp)
    this.mana = Math.min(this.maxMana, this.mana + mana)
  }

  buy(id: number) {
    const item = items[id]
    if (!item || this.items.length >= 6 || this.gold < item.price || this.items.includes(id)) return false
    this.gold -= item.price
    this.items.push(id)
    this.updateStats()
    return true
  }

  sell(slot: number) {
    if (!items[this.items[slot]]) return false
    this.gold += Math.floor(items[this.items[slot]].price * .7)
    this.items.splice(slot, 1)
    this.updateStats()
    return true
  }

  reset() {
    this.x = this.home.x
    this.y = this.home.y
    this.hp = this.maxHp
    this.mana = this.maxMana
    this.face = this.team === 0 ? -Math.PI / 4 : Math.PI * .75
    this.respawn = this.shield = this.stun = this.haste = this.slow = 0
    this.regen = this.invisible = this.attackTimer = this.think = 0
    this.lastHurt = -999
    this.hidden = this.retreat = false
    this.target = this.way = null
    this.hitBy.clear()
    this.invulnerable = this.hero ? 2 : 0
  }
}

export function makeHero(id: number, playerId: number) {
  const index = id % 5, team = id < 5 ? 0 : 1
  const data = heroes[id], base = bases[0]
  const spawnOffsets = [point(-45, -180), point(180, 45), point(65, -234), point(228,-75), point(95,-110)]
  if (team === Math.floor(playerId / 5)) {
    const pilotIndex = playerId % 5
    spawnOffsets[4] = spawnOffsets[pilotIndex]
    spawnOffsets[pilotIndex] = point(178,-175)
  }
  const p = point(base.x + spawnOffsets[index].x, base.y + spawnOffsets[index].y)
  const u = new Unit('hero', team, team ? mirrored(p) : p)
  u.heroId = u.sprite = id
  u.name = data.name
  u.range = data.range
  u.size = [110, 97, 94, 96, 108][index]
  u.lane = [0, 2, 1, 1, 0][index]
  u.side = [-43, 10, -52, 46, 42][index] * u.forward
  u.addGold(420)
  u.updateStats()
  return u
}

export function makeStructure(team: Team, lane: number, fraction = 0) {
  const core = fraction === 0
  const spot = lanes[lane].at(lanes[lane].length * (team ? 1 - fraction : fraction))
  const u = new Unit(core ? 'core' : 'turret', team, spot)
  u.sprite = (core ? 21 : 20) + team * 4
  u.size = core ? 210 : 156
  u.radius = core ? 84 : 49
  u.name = core ? 'Kristal' : 'Turret'
  u.lane = lane
  u.hp = u.maxHp = core ? 4800 : fraction < .25 ? 2860 : 2380
  u.range = core ? 350 : 397
  u.attack = core ? 200 : 192
  u.delay = core ? .88 : .96
  u.armor = core ? 28 : 16
  return u
}

export function makeMinion(team: Team, lane: number, index: number, time: number) {
  const ranged = index === 2
  const route = lanes[lane], start = ranged ? 68 : 154
  const side = ((index % 3) - 1) * 47
  const u = new Unit(ranged ? 'gunner' : 'melee', team, route.at(team ? route.length - start : start, side))
  const scale = 1 + Math.min(3.8, time / 174)
  u.sprite = (ranged ? 23 : 22) + team * 4
  u.size = ranged ? 63 : 51
  u.radius = ranged ? 21 : 16
  u.hp = u.maxHp = Math.round((ranged ? 362 : 437) * scale)
  u.attack = (ranged ? 50 : 39) * scale
  u.range = ranged ? 258 : 84
  u.speed = 182 + Math.min(64, time * .18)
  u.delay = ranged ? 1.21 : 1.04
  u.lane = lane
  u.side = side
  return u
}

export function makeBeast(index: number) {
  const boss = index === bossIndex
  const u = new Unit(boss ? 'boss' : 'beast', 2, camps[index])
  u.sprite = boss ? 29 : index % 2 ? 30 : 28
  u.name = boss ? 'HYDRA' : index % 2 ? 'FROST' : 'FERRO'
  u.size = boss ? 185 : 99
  u.radius = boss ? 70 : 33
  u.hp = u.maxHp = boss ? 4700 : 850
  u.range = boss ? 232 : 122
  u.speed = boss ? 126 : 164
  u.attack = boss ? 175 : 72
  u.armor = boss ? 21 : 8
  u.delay = boss ? .98 : 1.2
  return u
}