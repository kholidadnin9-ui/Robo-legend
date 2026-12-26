import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { createServer } from 'vite'

// Use the same TypeScript transform as the game without requiring a DOM or a second bundler.
const server = await createServer({
  configFile: false,
  appType: 'custom',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
after(() => server.close())
const { Match } = await server.ssrLoadModule('/src/game/match.ts')
const { defaultProfile, recordGame, achievements } = await server.ssrLoadModule('/src/game/profile.ts')
const { heroes, items } = await server.ssrLoadModule('/src/game/data.ts')
const { brush, distance } = await server.ssrLoadModule('/src/game/map.ts')

function advance(game, seconds) {
  for (let i = 0; i < seconds * 60 && !game.done; i++) game.tick(1/60)
}

test('both teams deploy five heroes, three waves, six turrets and a crystal', () => {
  const game = new Match(7, 'battle', 'Hard')
  advance(game, .5)
  assert.equal(game.player.team, 1)
  for (const team of [0, 1]) {
    const army = game.units.filter(u => u.team === team)
    assert.equal(army.filter(u => u.hero).length, 5)
    assert.equal(army.filter(u => u.kind === 'core').length, 1)
    for (const lane of [0, 1, 2]) {
      const deployed = army.filter(u => u.lane === lane)
      assert.equal(deployed.filter(u => u.kind === 'turret').length, 2)
      assert.equal(deployed.filter(u => u.soldier && u.walking).length, 3)
    }
  }
})

test('all ten pilots spend mana, respect cooldowns and deal damage', () => {
  assert.equal(heroes.length, 10)
  for (let id = 0; id < heroes.length; id++) {
    const game = new Match(id, 'practice', 'Normal')
    const p = game.player, enemy = game.heroes[(id+5)%10]
    enemy.x = p.x+90
    enemy.y = p.y
    assert.equal(p.level, 15)
    for (const k of [0, 1, 3, 2]) {
      const before = p.mana
      assert.equal(game.cast(p,k,enemy), true)
      assert.equal(p.mana, before - heroes[id].skills[k].cost)
      assert.equal(game.cast(p,k,enemy), false)
    }
    advance(game,.58)
    assert.ok(enemy.hp < enemy.maxHp)
  }
})

test('level, assists, respawn and item transactions persist through combat', () => {
  const game = new Match(0, 'battle', 'Normal')
  const p = game.player, enemy = game.heroes[5]
  assert.equal(game.cast(p,3), false)
  const attack = p.attack, gold = p.gold
  assert.ok(p.buy(0))
  assert.equal(p.attack, attack + items[0].attack)
  assert.ok(!p.buy(0) && !p.buy(8))
  assert.ok(p.sell(0))
  assert.equal(p.attack, attack)
  assert.equal(p.gold, gold - items[0].price + Math.floor(items[0].price * .7))
  game.hit(game.heroes[1], enemy, 100)
  game.hit(p, enemy, 20000)
  assert.ok(p.level > 1 && p.gold > gold)
  assert.deepEqual([p.kills, enemy.deaths, game.heroes[1].assists], [1,1,1])
  assert.ok(!enemy.alive)
  advance(game, enemy.respawn+.15)
  assert.ok(enemy.alive && enemy.hp === enemy.maxHp)
})

test('concealment, regen, recall interrupts and returning to base', () => {
  const game = new Match(2, 'battle', 'Normal')
  const p = game.player
  Object.assign(p, brush[0])
  advance(game,.1)
  assert.ok(!game.visibleTo(1,p))
  game.attack(p,null)
  assert.ok(game.visibleTo(1,p))
  game.recall()
  game.hit(game.heroes[6],p,550)
  assert.equal(p.recall,0)
  const hp = p.hp
  game.regenerate()
  advance(game,.6)
  assert.ok(p.hp > hp && p.regenCd > 0)
  game.recall()
  advance(game,3.1)
  assert.ok(distance(p,p.home) < 10)
})

test('a jungle boss grants a team-only buff; crystal destruction freezes the result', () => {
  for (const team of [0, 1]) {
    const game = new Match(1, 'battle', 'Normal')
    const boss = game.monsters.find(v => v.kind === 'boss')
    const attacker = game.heroes[team*5]
    game.hit(attacker,boss,50000)
    assert.ok(boss.respawn > 0)
    for (const h of game.heroes) assert.equal(h.buff > 0, h.team === team)
    const core = game.structures.find(u => u.kind === 'core' && u.team !== team)
    game.hit(attacker,core,50000)
    game.tick(1)
    assert.equal(game.winner,team)
    assert.equal(game.time,0)
    const profile = recordGame(defaultProfile,game.record)
    assert.equal(profile.games,1)
    assert.equal(profile.wins, Number(team === 0))
    assert.equal(profile.history[0].won,team === 0)
    assert.ok(achievements(profile).some(a => a.n >= a.target))
  }
})

test('autonomous waves and bots can finish an uncontested match', () => {
  const game = new Match(0,'battle','Normal')
  for (let i = 0; i < 30 * 720 && !game.done; i++) game.tick(1/30)
  assert.ok(game.done)
  assert.ok(game.score[0]+game.score[1] > 0)
  assert.ok(game.structures.some(u => u.kind === 'turret' && !u.alive))
  assert.equal(game.structures.filter(u => u.kind === 'core' && !u.alive).length,1)
  assert.ok(game.heroes.every(h => h.level <= 15 && Number.isFinite(h.hp)))
})