import { runAI } from './ai'
import type { Sound } from './audio'
import { colors, heroes, teamName, xpFor, type Difficulty, type Mode, type Skill } from './data'
import { bases, camps, clamp, clearLanding, direction, distance, inBrush, offset, point, seeded, SIZE, turretFractions, walls, type Point } from './map'
import type { MatchRecord } from './profile'
import { castSkill, updateZones, type Aim, type Zone } from './spells'
import { makeBeast, makeHero, makeMinion, makeStructure, Unit } from './unit'

type FxKind = 'slash' | 'burst' | 'beam' | 'shock' | 'impact' | 'text' | 'move' | 'rise' | 'dash'
export type Fx = Point & {
  kind: FxKind; color: string; radius: number; life: number; total: number
  angle: number; to?: Point; label?: string
}
export type Shot = Point & { from: Unit; to: Unit; amount: number; speed: number; color: string; heading: number }
export type Notice = { text: string; color: string; life: number; total: number; killer?: number; victim?: number }
export type PlaySound = (sound: Sound) => void

export class Match {
  readonly player: Unit
  readonly structures: Unit[] = []
  readonly monsters: Unit[] = []
  readonly heroes: Unit[] = []
  units: Unit[] = []
  fx: Fx[] = []
  shots: Shot[] = []
  zones: Zone[] = []
  notice: Notice | null = null
  feed: Notice[] = []
  score = [0, 0]
  time = 0
  nextWave = 0
  winner: number | null = null
  shake = 0
  cinematic = 0
  random = seeded(1807)
  play: PlaySound
  difficulty: Difficulty
  practice: boolean
  moveX = 0
  moveY = 0
  holding = false
  aim: Aim | null = null
  destination: Point | null = null
  tracking: Unit | null = null
  private tap = false
  private nextIncome = 1
  private nextAlarm = 0

  constructor(hero: number, mode: Mode, difficulty: Difficulty, play: PlaySound = () => {}) {
    this.difficulty = difficulty
    this.practice = mode === 'practice'
    this.play = play
    for (let i = 0; i < 10; i++) {
      const u = makeHero(i, hero)
      if (u.team !== Math.floor(hero / 5)) u.modifier = difficulty === 'Hard' ? 1.15 : difficulty === 'Easy' ? .74 : 1
      u.huntUntil = 24
      this.heroes.push(u)
    }
    this.player = this.heroes[hero]
    if (this.practice) {
      this.player.level = 15
      this.player.addGold(7580)
      this.player.updateStats()
    }
    for (const team of [0, 1] as const) {
      this.structures.push(makeStructure(team, 1))
      for (let lane = 0; lane < 3; lane++) {
        for (const t of turretFractions) this.structures.push(makeStructure(team, lane, t))
      }
    }
    this.monsters = camps.map((_, i) => makeBeast(i))
    this.units = [...this.heroes, ...this.structures, ...this.monsters]
    this.notify(`Hancurkan kristal tim ${teamName(1-this.player.team)}!`, '#ffdf86', 3)
  }

  get done() { return this.winner !== null }

  get record(): MatchRecord {
    const u = this.player
    return {
      date: Date.now(), hero: u.heroId, difficulty: this.difficulty, duration: Math.floor(this.time),
      score: [...this.score], won: this.winner === u.team, kills: u.kills, deaths: u.deaths,
      assists: u.assists, gold: u.income, level: u.level, creeps: u.creeps, damage: Math.round(u.damage),
      bosses: u.bosses, turrets: u.turrets,
    }
  }

  notify(text: string, color = '#effbff', life = 1.8) {
    this.notice = { text, color, life, total: life }
  }

  effect(kind: FxKind, pos: Point, color: string, radius: number, life: number, angle = 0, to?: Point, label?: string) {
    if (distance(this.player, pos) > 1530 || this.fx.length > 200) return
    this.fx.push({ x: pos.x, y: pos.y, kind, color, radius, life, total: life, angle,
      to: to && point(to.x, to.y), label })
  }

  text(pos: Unit, label: string, color: string, size = 20) {
    this.effect('text', point(pos.x + (this.random() - .5) * 44, pos.y - pos.size * 1.36), color, size, .86, 0, undefined, label)
  }

  private spawnWave() {
    for (const team of [0, 1] as const) {
      for (let lane = 0; lane < 3; lane++) {
        for (let j = 0; j < 3; j++) this.units.push(makeMinion(team, lane, j, this.time))
      }
    }
    this.nextWave = this.time + (this.time > 165 ? 12 : 16)
  }

  visibleTo(team: number, u: Unit) {
    if (u.team === team || (!u.hidden && u.invisible <= 0)) return true
    if (u.invisible > 0) return false
    return this.units.some(ally => ally.alive && ally.team === team && distance(ally, u) < 150)
  }

  acquire(u: Unit, range: number, policy: 'hero' | 'defend' | 'lane' = 'hero') {
    let nearest: Unit | null = null, best = Infinity
    for (const target of this.units) {
      if (target.team === u.team || !target.alive || target.invulnerable > 0) continue
      if (policy !== 'hero' && target.team === 2) continue
      const d = distance(u, target)
      if (d > range + target.radius * .67 || !this.visibleTo(u.team,target)) continue
      let score = d
      if (policy === 'hero') {
        if (target.hero) score -= 172
        if (target.team === 2 && target.target !== u) score += 95
        if (target === this.tracking) score -= 1000
      } else if (policy === 'defend') {
        if (target.soldier) score -= 900
        if (target === u.target) score -= 490
      } else if (target.structure && d < u.range + 16) score -= 48
      if (score < best) { nearest = target; best = score }
    }
    return nearest
  }

  within(from: Unit, to: Unit) { return distance(from,to) <= from.range + to.radius * .67 }

  walk(u: Unit, to: Point, dt: number, speed = 1) {
    const d = distance(u, to)
    if (d < 4 || !u.ready) return
    const step = Math.min(d, u.velocity * dt * speed)
    let dx = (to.x - u.x) / d, dy = (to.y - u.y) / d
    if (u.hero) {
      // Slide along a tangent so pursuing bots and click-to-move can round a rock.
      for (const wall of walls) {
        const r = wall.radius + 23
        if (Math.abs(u.x-wall.x) > r + step || Math.abs(u.y-wall.y) > r + step) continue
        const dist = distance(wall,u)
        if (dist > r+step || dist < 1) continue
        const nx = (u.x-wall.x)/dist, ny = (u.y-wall.y)/dist
        if (dx*nx + dy*ny >= 0) continue
        const turn = Math.sign(nx*dy-ny*dx) || 1
        dx = -turn*ny
        dy = turn*nx
      }
    }
    u.x = clamp(u.x + dx * step, 285, SIZE - 285)
    u.y = clamp(u.y + dy * step, 285, SIZE - 285)
    if (u.swing <= .09) u.face = Math.atan2(dy, dx)
    u.walking = true
    u.stride += step / 19
  }

  private giveXP(u: Unit, n: number) {
    if (u.level === 15) return
    u.xp += n
    while (u.level < 15 && u.xp >= xpFor(u.level)) {
      u.xp -= xpFor(u.level)
      u.level++
      u.updateStats()
      u.heal(80, 52)
      if (u.alive) this.effect('rise', u, '#ffdb62', 78, .94)
      if (u === this.player) {
        this.play('level')
        this.notify(u.level === 4 ? 'Level 4! Ultimate aktif' : `Naik ke level ${u.level}!`, '#ffda64')
      }
    }
  }

  private reward(u: Unit, xp: number, gold: number) {
    this.giveXP(u, xp)
    u.addGold(gold)
    if (u === this.player && u.alive) this.text(u, `+${gold}`, '#ffd144', 17)
  }

  private destroy(victim: Unit, attacker: Unit) {
    victim.hp = 0
    victim.target = victim.way = null
    victim.recall = victim.regen = victim.invisible = 0
    this.effect('burst', victim, victim.team === 2 ? '#e589ff' : colors[victim.team], victim.size, .63)
    if (victim.kind === 'core') {
      this.winner = 1 - victim.team
      return
    }
    if (victim.kind === 'turret') {
      for (const u of this.heroes) if (u.team === attacker.team) this.reward(u, 70, 120)
      if (attacker.hero) attacker.turrets++
      this.notify(`Turret tim ${teamName(victim.team)} hancur!`, colors[attacker.team], 2.4)
      if (distance(this.player, victim) < 825) this.play('blast')
      return
    }
    if (victim.hero) {
      let killer = attacker
      let recent = this.time - 8
      if (!attacker.hero) {
        for (const [hero, t] of victim.hitBy) if (t >= recent) { killer = hero; recent = t }
      }
      victim.deaths++
      victim.respawn = this.practice && victim === this.player ? 3 : Math.min(18, 6 + Math.floor(victim.level * .78))
      this.score[1 - victim.team]++
      if (killer.hero) {
        killer.kills++
        this.reward(killer, 155 + victim.level * 12, 205 + victim.level * 12)
      }
      for (const [hero, t] of victim.hitBy) {
        if (hero !== killer && this.time - t < 8) { hero.assists++; this.reward(hero, 86, 104) }
      }
      this.feed.unshift({ text: killer.name || 'Minion', killer: killer.heroId, victim: victim.heroId, color: colors[1 - victim.team], life: 4.2, total: 4.2 })
      this.feed.length = Math.min(this.feed.length, 3)
      if (victim === this.player) {
        this.play('death')
        this.resetCommands()
      } else if (killer === this.player) {
        this.notify(`${victim.name} dieliminasi!`, '#ffe397')
        this.play('buy')
      }
      return
    }
    if (victim.kind === 'boss') {
      victim.respawn = 90
      for (const hero of this.heroes) if (attacker.team === hero.team) {
        this.reward(hero, 295, 365)
        hero.buff = 45
        hero.bosses++
      }
      this.notify(`Tim ${teamName(attacker.team)} menaklukkan Hydra!`, '#ed98ff', 3.4)
      this.play('level')
      return
    }
    if (victim.kind === 'beast') {
      victim.respawn = 37
      if (attacker.hero) {
        attacker.huntUntil = this.time + 34
        attacker.heal(205, 106)
        this.reward(attacker, 142, 148)
        attacker.creeps++
      }
      return
    }
    if (attacker.hero) attacker.creeps++
    for (const u of this.heroes) {
      if (u.team !== attacker.team || !u.alive) continue
      if (u === attacker) this.reward(u, 60, 59)
      else if (distance(u, victim) < 611) this.reward(u, 45, 29)
    }
  }

  hit(from: Unit, to: Unit, amount: number, spell?: Skill, center?: Point) {
    if (!to.alive || to.invulnerable > 0 || from.team === to.team || this.done) return
    const pierce = spell?.effect === 'pierce'
    const defense = 100 / (100 + to.armor * (pierce ? .18 : 1))
    let damage = amount * from.damageScale * defense
    if (to.structure) {
      if (spell) damage *= .51
      if (from.soldier) damage *= 1.22
      if (to.kind === 'core' && from.hero && !this.units.some(u => u.soldier && u.alive && u.team === from.team && distance(u,to) < 500)) damage *= .65
    }
    if (from.structure && to.hero) damage *= 1.28 + Math.min(.72, this.time / 230)
    if (to.hero && from.hero) to.hitBy.set(from, this.time)
    if (to.team === 2 && !to.retreat && from.alive) to.target = from
    if (to.kind === 'core' && to.team === this.player.team && this.time > this.nextAlarm) {
      this.nextAlarm = this.time + 10
      this.notify('Kristal kita diserang!', '#ff8582', 2.6)
      this.play('blast')
    }
    if (to.shield > 0) {
      const absorb = Math.min(to.shield, damage)
      damage -= absorb
      to.shield -= absorb
    }
    to.lastHurt = this.time
    to.flash = .13
    if (to.recall > 0 && to === this.player) this.notify('Recall terputus')
    to.recall = 0
    if (from.hero) {
      if (to.hero) from.damage += Math.min(damage, to.hp)
      if (!to.structure && (spell?.effect === 'drain' || (!spell && from.leech))) from.heal(damage * (spell ? .39 : from.leech))
      if (spell && !to.structure && to.kind !== 'boss') {
        if (spell.effect === 'stun') to.stun = Math.max(to.stun, spell.cd >= 20 ? 1.34 : .75)
        if (spell.effect === 'slow' || spell.effect === 'pull') to.slow = 2.2
        if (center && spell.effect === 'pull') {
          to.x += (center.x - to.x) * .77
          to.y += (center.y - to.y) * .77
        }
      }
    }
    if (to === this.player || from === this.player) {
      if (damage > 0) this.text(to, `${Math.ceil(damage)}`, to === this.player ? '#ff7b72' : spell ? '#92f6ff' : '#ffffff', damage > 295 ? 25 : 19)
      if (!spell) this.play('hit')
    }
    this.effect('impact', point(to.x, to.y - to.size * .52), colors[from.team], damage > 100 ? 44 : 22, .21)
    to.hp -= damage
    if (to.hp <= 0) this.destroy(to, from)
  }

  attack(from: Unit, to: Unit | null) {
    if (!from.ready || from.attackTimer > 0 || (to && (!to.alive || !this.within(from, to)))) return
    from.attackTimer = from.interval
    from.swing = .28
    if (to) from.face = direction(from, to)
    from.invisible = 0
    from.hidden = false
    from.revealed = 1.75
    const color = from.hero ? heroes[from.heroId].color : colors[from.team]
    if (from.range < 200) {
      this.effect('slash', from, color, from.range * .92, .27, from.face)
      if (to) this.hit(from, to, from.attack)
      else if (from === this.player) this.play('hit')
    } else if (to) {
      this.shots.push({ x: from.x, y: from.y - from.size * (from.structure ? 1.05 : .58), from, to,
        amount: from.attack, speed: from.structure ? 826 : 1090, color, heading: from.face })
      if (from === this.player || (from.structure && to === this.player)) this.play('laser')
    } else {
      this.effect('beam', from, color, 6, .2, from.face, offset(from, from.face, from.range))
      this.play('laser')
    }
  }

  private moveShots(dt: number) {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i], target = point(s.to.x, s.to.y - s.to.size * .55)
      const remaining = distance(s, target), delta = s.speed * dt
      if (remaining <= delta + 12 || !s.to.alive) {
        this.hit(s.from, s.to, s.amount)
        this.shots.splice(i,1)
      } else {
        s.heading = direction(s, target)
        s.x += (target.x - s.x) / remaining * delta
        s.y += (target.y - s.y) / remaining * delta
      }
    }
  }

  cooldown(u: Unit, s: Skill) { return s.cd * u.cdRate * (this.practice && u === this.player ? .14 : 1) }

  cast(u: Unit, index: number, target?: Unit, aim?: Aim) { return castSkill(this, u, index, target, aim) }

  regenerate(u = this.player) {
    if (!u.ready) return
    if (u.regenCd > 0) {
      if (u === this.player) this.notify(`Regen siap dalam ${Math.ceil(u.regenCd)} dtk`, '#c0f8df', 1.1)
      return
    }
    u.regen = 5
    u.regenCd = this.practice && u === this.player ? 6 : 30
    if (u === this.player) this.play('heal')
    this.effect('rise', u, '#57ff9d', 71, .7)
  }

  recall() {
    const u = this.player
    if (!u.alive || u.stun > 0) return
    if (u.recall > 0) { u.recall = 0; return }
    this.resetCommands()
    u.recall = 3
    this.play('heal')
  }

  resetCommands() {
    this.moveX = this.moveY = 0
    this.holding = this.tap = false
    this.tracking = this.destination = null
    this.aim = null
  }

  order(pos: Point, target: Unit | null = null) {
    const u = this.player
    if (!u.alive) return
    u.recall = 0
    this.tracking = target
    this.destination = target ? null : clearLanding(pos)
    if (this.destination) this.effect('move', this.destination, '#71f2ff', 50, .55)
  }

  basic() {
    if (!this.player.alive) return
    this.player.recall = 0
    if (!this.moveX && !this.moveY && !this.tracking && !this.acquire(this.player, this.player.range)) {
      this.tracking = this.acquire(this.player, 494)
    }
    this.tap = true
  }

  private control(dt: number) {
    const p = this.player
    const manual = this.moveX || this.moveY
    if (manual && p.recall) p.recall = 0
    if (!p.ready) return
    if (manual) {
      this.tracking = this.destination = null
      this.walk(p, point(p.x + this.moveX * 300, p.y + this.moveY * 300), dt, Math.min(1,Math.hypot(this.moveX, this.moveY)))
    }
    if (this.tracking && (!this.tracking.alive || !this.visibleTo(p.team, this.tracking))) this.tracking = null
    if (this.tracking || this.holding || this.tap) {
      const target = this.tracking ?? this.acquire(p, p.range) ?? (!manual ? this.acquire(p, 494) : null)
      if (target && !this.within(p, target)) {
        if (!manual) this.walk(p, target, dt)
      } else this.attack(p, target)
      this.tap = false
      if (target) this.destination = null
    } else if (this.destination && !manual) {
      if (distance(p, this.destination) < 7) this.destination = null
      else this.walk(p, this.destination, dt)
    }
  }

  private timers(u: Unit, dt: number) {
    u.attackTimer = Math.max(0, u.attackTimer - dt)
    u.flash = Math.max(0, u.flash - dt)
    u.swing = Math.max(0, u.swing - dt)
    if (u.slow > 0) u.slow -= dt
    if (u.stun > 0) u.stun -= dt
    if (u.hero) {
      for (let k = 0; k < 4; k++) u.cds[k] = Math.max(0, u.cds[k] - dt)
      u.shopTimer -= dt
      u.skillDelay -= dt
      u.haste = Math.max(0, u.haste - dt)
      u.regenCd = Math.max(0, u.regenCd - dt)
      u.buff = Math.max(0, u.buff - dt)
      u.invulnerable = Math.max(0, u.invulnerable - dt)
      u.invisible = Math.max(0, u.invisible - dt)
      u.revealed = Math.max(0, u.revealed - dt)
      if (u.shield > 0 && (u.shieldTime -= dt) <= 0) u.shield = 0
    }
  }

  private sustain(u: Unit, dt: number) {
    if (u.recall > 0) {
      u.recall -= dt
      if (u.recall <= 0) {
        u.x = u.home.x; u.y = u.home.y
        this.effect('rise', u, '#69dbff', 86, .76)
        this.play('heal')
      }
    }
    u.hidden = u.revealed <= 0 && inBrush(u)
    if (u.regen > 0) { u.regen -= dt; u.heal(u.maxHp * dt * .072, u.maxMana * dt * .10) }
    if (distance(u,bases[u.team]) < 313) u.heal(dt * u.maxHp * .15, dt * u.maxMana * .2)
    const mpRate = this.practice && u === this.player ? 112 : 5.5 + u.level * .38
    u.heal(dt * u.maxHp * (this.time - u.lastHurt < 5 ? .0012 : .009), dt * mpRate)
  }

  // Soft separation keeps waves readable but lets pilots move through a packed lane.
  private separate(dt: number) {
    for (let i = 0; i < this.units.length; i++) {
      const a = this.units[i]
      if (!a.alive || a.structure) continue
      for (let j = i + 1; j < this.units.length; j++) {
        const b = this.units[j]
        if (!b.alive) continue
        const dx = b.x - a.x, dy = b.y - a.y, r = (a.radius + b.radius) * (b.structure ? .87 : 1.14)
        if (dx >= r || dx <= -r || dy >= r || dy <= -r) continue
        const d = Math.sqrt(dx*dx + dy*dy)
        if (d >= r || !d) continue
        const k = (r-d) * Math.min(.75, dt*8) / d
        const share = b.structure ? 1 : a === this.player ? .08 : a.hero && b.soldier ? .25 : .5
        a.x -= dx * k * share; a.y -= dy * k * share
        b.x += dx * k * (1-share); b.y += dy * k * (1-share)
      }
    }
  }

  tick(dt: number) {
    if (this.done) return
    this.time += dt
    if (this.time >= this.nextWave) this.spawnWave()
    if (this.time >= this.nextIncome) {
      this.nextIncome++
      for (const u of this.heroes) {
        u.addGold(u.modifier > 1 ? 9 : 7)
        this.giveXP(u, 4)
      }
    }
    this.shake = Math.max(0, this.shake - dt * 24)
    this.cinematic = Math.max(0, this.cinematic - dt)
    if (this.notice && (this.notice.life -= dt) <= 0) this.notice = null
    this.feed = this.feed.filter(m => (m.life -= dt) > 0)
    this.fx = this.fx.filter(f => (f.life -= dt) > 0)
    this.moveShots(dt)
    updateZones(this, dt)
    for (const u of this.units) {
      if (this.done) return
      u.walking = false
      this.timers(u, dt)
      if (!u.alive) {
        if (u.respawn > 0 && (u.respawn -= dt) <= 0) {
          u.reset()
          this.effect('rise', u, colors[u.team], 80, .86)
          if (u === this.player) { this.play('heal'); this.notify('Kembali ke arena!') }
        }
        continue
      }
      if (u.hero) this.sustain(u,dt)
      u.think -= dt
      if (u === this.player) this.control(dt)
      else if (u.ready) runAI(this, u, dt)
    }
    this.units = this.units.filter(u => !u.soldier || u.alive)
    this.separate(dt)
  }
}