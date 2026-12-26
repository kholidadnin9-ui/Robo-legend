import { heroes, type Skill } from './data'
import { clamp, clearLanding, distance, direction, offset, point, type Point } from './map'
import type { Match } from './match'
import type { Unit } from './unit'

export type Zone = Point & {
  source: Unit; skill: Skill; damage: number; color: string; duration: number; next: number; ticks: number
}

export type Aim = { index: number; angle: number; extent: number; cancel: boolean }

function harmLine(g: Match, u: Unit, end: Point, s: Skill, damage: number) {
  const dx = end.x - u.x, dy = end.y - u.y
  const lenSq = dx * dx + dy * dy || 1
  for (const other of g.units) {
    if (other.team === u.team || !other.alive) continue
    const t = clamp(((other.x - u.x) * dx + (other.y - u.y) * dy) / lenSq, 0, 1)
    const p = point(u.x + dx*t, u.y + dy*t)
    if (distance(p,other) <= s.radius + other.radius * .68) g.hit(u, other, damage, s)
  }
}

export function castSkill(g: Match, u: Unit, index: number, chosen?: Unit, aim?: Aim) {
  if (!u.hero || !u.alive || g.done) return false
  const h = heroes[u.heroId], s = h.skills[index]
  if (!s) return false
  const player = u === g.player
  const reason = index === 3 && u.level < 4 ? 'Ultimate terbuka di level 4'
    : u.cds[index] > 0 ? `${s.name} siap dalam ${Math.ceil(u.cds[index])} dtk`
    : u.mana < s.cost ? 'Mana tidak cukup' : u.stun > 0 ? 'Terkena stun' : ''
  if (reason) {
    if (player) g.notify(reason, '#ffdd82', 1.1)
    return false
  }
  const target = aim ? null : chosen ?? g.acquire(u, s.reach + s.radius * .65)
  const color = h.color
  const manualDash = player && s.kind === 'dash' && (g.moveX || g.moveY)
  if (aim) u.face = aim.angle
  else if (manualDash) u.face = Math.atan2(g.moveY, g.moveX)
  else if (target) u.face = direction(u, target)
  const power = s.power * (u.attack + u.magic * 1.18)
  u.mana -= s.cost
  u.cds[index] = g.cooldown(u, s)
  u.recall = 0
  u.swing = .33
  u.revealed = 2
  u.invisible = 0
  u.hidden = false
  if (player) {
    g.play(index === 3 ? 'ult' : 'skill')
    if (index === 3) { g.shake = 8; g.cinematic = .79 }
    else g.shake = 2.8
    g.notify(s.name, h.color, 1)
  } else if (index === 3 && distance(g.player,u) < 650) g.play('skill')
  if (s.kind === 'shield' || s.kind === 'haste' || s.kind === 'cloak') {
    for (const ally of g.heroes) {
      if (ally !== u && (s.effect !== 'team' || ally.team !== u.team || !ally.alive || distance(u,ally) > s.radius)) continue
      if (s.kind === 'shield') {
        ally.shield = Math.max(ally.shield, power)
        ally.shieldTime = 5
      } else {
        ally.haste = s.kind === 'cloak' ? 4 : 5
        if (s.kind === 'cloak') ally.invisible = 4
      }
      g.effect('rise', ally, color, 84, .58)
    }
  } else if (s.kind === 'beam' || s.kind === 'dash') {
    const travel = s.kind === 'dash' && target && !manualDash ? Math.min(s.reach, distance(u,target) + 37) : s.reach
    const end = offset(u, u.face, travel)
    harmLine(g, u, end, s, power)
    if (s.kind === 'dash') {
      g.effect('dash', u, color, s.radius, .38, u.face, end)
      const landing = clearLanding(end)
      u.x = landing.x
      u.y = landing.y
      if (player) g.destination = null
      g.effect('shock', u, color, s.radius * 1.45, .38)
    } else {
      g.effect('beam', u, color, s.radius * (index === 3 ? .88 : .48), index === 3 ? .73 : .39, u.face, end)
      g.effect('burst', end, color, s.radius * .83, .41)
    }
  } else {
    const reach = aim ? s.reach * aim.extent : s.reach
    const pos = offset(u, u.face, target ? Math.min(distance(u,target), reach) : reach)
    const delay = s.kind === 'spin' ? 0 : index === 3 ? .38 : .16
    g.zones.push({ x: pos.x, y: pos.y, source: u, skill: s, damage: power, color,
      duration: delay, next: delay, ticks: s.kind === 'spin' ? 5 : 1 })
  }
  return true
}

export function updateZones(g: Match, dt: number) {
  for (let i = g.zones.length - 1; i >= 0; i--) {
    const z = g.zones[i], s = z.skill
    const spin = s.kind === 'spin'
    if (spin) {
      if (!z.source.alive) { g.zones.splice(i,1); continue }
      z.x = z.source.x; z.y = z.source.y
    }
    z.next -= dt
    if (z.next > 0) continue
    for (const v of g.units) {
      if (!v.alive || z.source.team === v.team || distance(v,z) > s.radius + v.radius * .67) continue
      g.hit(z.source, v, spin ? z.damage / 5 : z.damage, s, z)
    }
    g.effect('shock', z, z.color, s.radius, spin ? .38 : .54)
    if (!spin) g.effect('burst', z, z.color, s.radius, s.cd >= 20 ? .82 : .47)
    else g.effect('slash', z, z.color, s.radius, .43, z.ticks * 2.33)
    if (s.cd >= 20 && distance(z,g.player) < 380) g.shake = 6
    if (--z.ticks <= 0) g.zones.splice(i, 1)
    else z.next = .43
  }
}