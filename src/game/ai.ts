import { heroes } from './data'
import type { Match } from './match'
import { bases, direction, distance, lanes, offset } from './map'
import type { Unit } from './unit'

const builds = [
  [3, 11, 4, 5, 2, 7], [0, 10, 2, 4, 1, 5], [0, 10, 1, 2, 5, 4],
  [6, 9, 7, 8, 5, 4], [0, 10, 1, 2, 5, 7],
]

function advance(u: Unit, amount: number) {
  const route = lanes[u.lane]
  return route.at(route.progress(u) + u.forward * amount, u.side)
}

function enemyCloseToBase(g: Match, bot: Unit) {
  let nearest: Unit | null = null, best = 790
  for (const v of g.units) {
    if (v.team !== 1 - bot.team || !v.alive || v.structure) continue
    const d = distance(v, bases[bot.team])
    if (d < best && g.visibleTo(bot.team, v)) { best = d; nearest = v }
  }
  return nearest
}

function chooseBotGoal(g: Match, bot: Unit) {
  const ratio = bot.hp / bot.maxHp
  const home = bases[bot.team]
  const enemyBase = bases[1 - bot.team]
  const baseThreat = enemyCloseToBase(g, bot)
  const easy = bot.modifier < 1
  if (bot.retreat && ratio > .84) bot.retreat = false
  if (ratio < (easy ? .12 : .235) && distance(bot, enemyBase) > 360) bot.retreat = true
  if (ratio < .56) g.regenerate(bot)
  bot.target = null
  if (bot.retreat && (!baseThreat || ratio < .18)) {
    bot.way = bot.home
    return
  }

  if (baseThreat && distance(bot, enemyBase) > 865 && (bot.heroId % 5 !== 1 || distance(bot, home) < 1700)) {
    bot.target = baseThreat
    bot.way = null
    return
  }

  // Prefer a low health enemy or peel for a threatened teammate, then farm the lane.
  let victim: Unit | null = null, best = 600
  const sight = easy ? 449 : 536
  for (const v of g.heroes) {
    if (v.team === bot.team || !v.alive) continue
    const dist = distance(v, bot)
    if (dist > 765 || !g.visibleTo(bot.team, v)) continue
    const helping = !easy && g.heroes.some(ally => ally !== bot && ally.team === bot.team &&
      ally.alive && g.time - ally.lastHurt < 3 && distance(v, ally) < 358)
    if (dist > sight && !helping) continue
    const score = dist - (helping ? 204 : 0) - (1 - v.hp / v.maxHp) * 125
    if (score < best) { best = score; victim = v }
  }
  if (!victim) victim = g.acquire(bot, 419, 'lane')

  // Assassins clear a jungle camp when the route is quiet; never pull the boss alone.
  if (!victim && bot.heroId % 5 === 2 && ratio > .5 && g.time > bot.huntUntil) {
    const beast = g.monsters.find(m => m.alive && m.kind !== 'boss' && distance(m, bot) < 610)
    if (beast) victim = beast
  }
  if (!victim && ratio > .4) {
    victim = g.monsters.find(m => m.alive && m.target === bot && distance(m,bot) < 270) ?? null
  }

  // Don't chase into live defenses without an escort, unless the core is exposed.
  const waypoint = advance(bot, 230)
  for (const tower of g.structures) {
    if (!tower.alive || tower.team === bot.team || distance(bot, tower) > tower.range + 364) continue
    if (distance(tower, victim ?? waypoint) > tower.range + 30) continue
    if (tower.kind === 'core' && (tower.hp < tower.maxHp * .35 || ratio > .56)) continue
    if (tower.hp < 440 || (bot.level >= 9 && ratio > .67)) continue
    const escorted = g.units.some(v => v.team === bot.team && v.alive && v !== bot && !v.structure &&
      distance(v, tower) < tower.range && (v.soldier || v.hp > v.maxHp * .36))
    if (!escorted) {
      const guard = offset(tower, direction(tower, bot), tower.range + 68)
      bot.way = guard
      return
    }
  }
  bot.target = victim
  bot.way = victim ? null : waypoint
}

function botCast(g: Match, bot: Unit, target: Unit) {
  if (bot.skillDelay > 0) return
  const d = distance(bot, target)
  const skills = heroes[bot.heroId].skills
  const easy = bot.modifier < 1
  const order = bot.hp < bot.maxHp * .55 ? [1, 3, 0, 2] : [3, 0, 2, 1]
  for (const index of order) {
    const s = skills[index]
    if (bot.cds[index] > 0 || s.cost > bot.mana || (index === 3 && (bot.level < 4 || !target.hero))) continue
    if (!target.hero && index > 1) continue
    if (s.kind === 'shield' || s.kind === 'haste' || s.kind === 'cloak') {
      if (d > Math.max(250, bot.range) || !target.hero || (s.kind === 'shield' && bot.shield > 0)) continue
    } else if (d > s.reach + s.radius * .62 + target.radius) continue
    if (s.kind === 'dash' && d < 84 && index !== 3) continue
    if (easy && g.random() < .6) continue
    if (g.cast(bot, index, target)) {
      bot.skillDelay = (easy ? 2.6 : bot.modifier > 1 ? .53 : 1.12) + g.random() * .5
      break
    }
  }
}

function botAI(g: Match, u: Unit, dt: number) {
  if (u.shopTimer <= 0 && u.items.length < 6) {
    u.buy(builds[u.heroId % 5][u.items.length])
    u.shopTimer = 3 + g.random() * 4
  }
  if (u.think <= 0) {
    u.think = (u.modifier < 1 ? .45 : u.modifier > 1 ? .13 : .24) + g.random() * .09
    chooseBotGoal(g, u)
    if (u.target) botCast(g, u, u.target)
  }
  const v = u.target
  if (v?.alive) {
    const d = distance(u,v)
    if (!g.within(u, v)) g.walk(u, v, dt)
    else {
      g.attack(u, v)
      if (u.range > 250 && v.hero && v.range < 180 && d < 198 && u.attackTimer < u.interval * .75) {
        g.walk(u, offset(u, direction(v,u), 150), dt)
      }
    }
  } else if (u.way) g.walk(u, u.way, dt)
}

function beastAI(g: Match, u: Unit, dt: number) {
  const boss = u.kind === 'boss'
  if (u.think <= 0) {
    u.think = .21
    if (distance(u, u.home) > (boss ? 320 : 400)) u.retreat = true
    if (distance(u,u.home) < 15) u.retreat = false
    if (u.retreat || !u.target?.alive || distance(u, u.target) > 488 || !g.visibleTo(2, u.target)) {
      u.target = u.retreat ? null : g.heroes.find(h => h.alive && distance(h, u) < (boss ? 266 : 165) && g.visibleTo(2, h)) ?? null
    }
  }
  if (u.target?.alive) {
    if (g.within(u, u.target)) g.attack(u, u.target)
    else g.walk(u, u.target, dt)
  } else {
    g.walk(u, u.home, dt)
    if (g.time - u.lastHurt > 5) u.heal(u.maxHp * dt * .065)
  }
}

export function runAI(g: Match, u: Unit, dt: number) {
  if (u.hero) return botAI(g, u, dt)
  if (u.team === 2) return beastAI(g, u, dt)
  if (u.structure) {
    if (u.attackTimer > 0) return
    if (u.think <= 0 || u.target && !u.target.alive) {
      u.target = g.acquire(u, u.range, 'defend')
      u.think = .16
    }
    if (u.target?.alive && g.within(u, u.target)) g.attack(u, u.target)
    return
  }
  if (u.think <= 0 || (u.target && !u.target.alive)) {
    u.think = .2 + g.random() * .1
    u.target = g.acquire(u, u.kind === 'gunner' ? 310 : 227, 'lane')
    u.way = u.target ?? advance(u, 127)
  }
  if (u.target?.alive && g.within(u, u.target)) g.attack(u, u.target)
  else if (u.way) g.walk(u, u.way, dt)
}