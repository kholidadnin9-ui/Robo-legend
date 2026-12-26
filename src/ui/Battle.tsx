import { useCallback, useEffect, useReducer, useRef, useState, type PointerEvent } from 'react'
import { audio } from '../game/audio'
import { heroes, keys, type Mode } from '../game/data'
import { Match } from '../game/match'
import type { MatchRecord } from '../game/profile'
import { Renderer } from '../game/renderer'
import { loadArt } from '../game/terrain'
import { BattlePanel, Result, type Overlay } from './BattlePanels'
import { FloorHud, localPosition, TopHud } from './Controls'
import { Portrait, type SettingsProps } from './common'
import './battle.css'

type Props = SettingsProps & {
  pilot: string; mode: Mode; hero: number; home: () => void; replay: () => void; finish: (record: MatchRecord) => void
}

export function Battle({ hero, pilot, mode, options, change, home, replay, finish }: Props) {
  const [game] = useState(() => new Match(hero, mode, options.difficulty, s => audio.play(s)))
  const [panel, setPanel] = useState<Overlay>(null)
  const [renderer, setRenderer] = useState<Renderer | null>(null)
  const [failed, setFailed] = useState(false)
  const [ended, setEnded] = useState(false)
  const [, refresh] = useReducer(i => i + 1, 0)
  const canvas = useRef<HTMLCanvasElement>(null)
  const minimap = useRef<HTMLCanvasElement>(null)
  const recorded = useRef(false)

  useEffect(() => {
    let disposed = false
    loadArt().then(art => {
      if (disposed || !canvas.current || !minimap.current) return
      setRenderer(new Renderer(canvas.current, minimap.current, art))
      audio.battle = true
      audio.play('start')
      const focused = document.activeElement
      if (focused instanceof HTMLElement) focused.blur()
    }).catch(() => { if (!disposed) setFailed(true) })
    return () => { disposed = true; audio.battle = false }
  }, [])

  const go = useCallback((value: Overlay) => {
    game.holding = false
    game.moveX = game.moveY = 0
    game.aim = null
    setPanel(value)
    audio.play('ui')
  }, [game])

  const end = useCallback(() => {
    if (recorded.current) return
    recorded.current = true
    audio.battle = false
    audio.play(game.winner === game.player.team ? 'win' : 'loss')
    if (!game.practice) finish(game.record)
    setEnded(true)
    setPanel(null)
  }, [finish, game])

  function surrender() {
    if (game.practice) { home(); return }
    const core = game.structures.find(v => v.team === game.player.team && v.kind === 'core')!
    core.hp = 0
    game.winner = 1 - game.player.team
    end()
  }

  useEffect(() => {
    if (!renderer || !canvas.current) return
    function resize() {
      if (!renderer) return
      renderer.resize(options.detail)
      renderer.paint(game, pilot, options)
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas.current)
    return () => observer.disconnect()
  }, [renderer, game, pilot, options])

  // Fixed simulation steps keep attacks, AI and cooldowns independent of screen refresh rate.
  useEffect(() => {
    if (!renderer || panel !== null || ended) return
    let last = performance.now(), frameId = 0, elapsed = 0, lastPaint = 0, hud = 0
    const step = 1/60
    const frame = (now: number) => {
      elapsed += Math.max(0,Math.min((now-last)/1000,.14))
      last = now
      while (elapsed >= step && !game.done) { game.tick(step); elapsed -= step }
      if (now - lastPaint >= (options.detail ? 12 : 29) || game.done) {
        renderer.paint(game, pilot, options)
        lastPaint = now
      }
      if (now-hud >= 50) { refresh(); hud = now }
      if (game.done) end()
      else frameId = requestAnimationFrame(frame)
    }
    frameId = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(frameId)
  }, [game, renderer, options, panel, ended, pilot, end])

  useEffect(() => {
    if (!renderer || ended) return
    const held = new Set<string>()
    const axis = (a: string, b: string) => Number(held.has(a) || held.has(b))
    const update = () => {
      game.moveX = axis('d','arrowright') - axis('a','arrowleft')
      game.moveY = axis('s','arrowdown') - axis('w','arrowup')
    }
    const motion = ['w','a','s','d','arrowleft','arrowright','arrowup','arrowdown']
    function down(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey || game.done) return
      const key = e.key.toLowerCase()
      if (key === 'escape') {
        e.preventDefault()
        if (!e.repeat) go(panel === null || panel === 'guide' || panel === 'settings' || panel === 'quit' ? 'pause' : null)
        return
      }
      if ((key === 'i' || key === 'tab') && (!panel || panel === 'stats' || panel === 'shop')) {
        e.preventDefault()
        const next = key === 'i' ? 'shop' : 'stats'
        if (!e.repeat) go(panel === next ? null : next)
        return
      }
      if (panel) return
      if (motion.includes(key)) {
        e.preventDefault(); held.add(key); update()
      } else if (key === ' ') {
        e.preventDefault(); game.holding = true; if (!e.repeat) game.basic()
      } else if (!e.repeat) {
        const id = keys.indexOf(e.key.toUpperCase())
        if (id !== -1) game.cast(game.player, id)
        else if (key === 'b') game.recall()
        else if (key === 'g') game.regenerate()
      }
    }
    function up(e: KeyboardEvent) {
      const key = e.key.toLowerCase()
      if (motion.includes(key)) { held.delete(key); update() }
      if (key === ' ') game.holding = false
    }
    function clear() { held.clear(); update(); game.holding = false; game.aim = null }
    function visibility() { if (document.hidden && !panel && !game.done) go('pause') }
    window.addEventListener('keydown',down)
    window.addEventListener('keyup',up)
    window.addEventListener('blur',clear)
    document.addEventListener('visibilitychange',visibility)
    return () => {
      window.removeEventListener('keydown',down)
      window.removeEventListener('keyup',up)
      window.removeEventListener('blur',clear)
      document.removeEventListener('visibilitychange',visibility)
    }
  }, [game, renderer, ended, panel, go])

  function order(e: PointerEvent<HTMLCanvasElement>) {
    if (!renderer || panel || game.done) return
    e.preventDefault()
    const local = localPosition(e.clientX, e.clientY, e.currentTarget)
    const pos = renderer.world(local.x,local.y)
    game.order(pos, renderer.pick(game,pos))
  }

  const p = game.player
  return <main className="battle" data-battle onContextMenu={e => e.preventDefault()}>
    <div className="battle-inner">
      <div className={`arena-content ${!p.alive ? 'dead' : ''}`} inert={!!panel || ended || !renderer}>
        <canvas ref={canvas} className="world" onPointerDown={order} aria-label="Arena pertempuran 5 vs 5"/>
        <div className={`corner-shade ${p.alive && p.hp < p.maxHp*.24 ? 'critical' : ''}`}/>
        <TopHud game={game} go={go} minimap={minimap}/>
        <FloorHud game={game} go={go}/>
      </div>
      {!renderer && <div className="loading-screen">
        <Portrait id={hero}/><b>{heroes[hero].name}</b>
        {failed ? <><p>Arena gagal dimuat.</p><button className="secondary" onClick={home}>Menu utama</button></>
          : <><div/><span>Menyiapkan arena...</span></>}
      </div>}
      {panel && <BattlePanel game={game} go={go} panel={panel} options={options} change={change} pilot={pilot} surrender={surrender}/>}
      {ended && <Result game={game} pilot={pilot} home={home} replay={replay}/>}
    </div>
  </main>
}