import { useRef, type CSSProperties, type PointerEvent, type RefObject } from 'react'
import { ChevronUp, ChevronsUp, EyeOff, Lock, Pause, Plus, Shield, ShoppingBag, Skull, Sword, Swords, Handshake } from 'lucide-react'
import { clock, heroes, keys, xpFor } from '../game/data'
import type { Unit } from '../game/unit'
import type { Match } from '../game/match'
import { ISO, point, SIZE } from '../game/map'
import type { Overlay } from './BattlePanels'
import { Portrait, SkillArt } from './common'

type HUDProps = { game: Match; go: (panel: Overlay) => void }

// Portrait phones use a clockwise landscape playfield. Convert pointers into its local axes.
export function localPosition(clientX: number, clientY: number, el: HTMLElement) {
  const rect = el.getBoundingClientRect()
  if (window.matchMedia('(orientation: portrait)').matches) return point(clientY - rect.top, rect.right - clientX)
  return point(clientX - rect.left, clientY - rect.top)
}

function Headshots({ units }: { units: Unit[] }) {
  return <span className="score-headshots">{units.map(u => <span key={u.heroId}>
    <Portrait id={u.heroId}/>{u.alive ? <i style={{width:`${100*u.hp/u.maxHp}%`}}/> : <b>{Math.ceil(u.respawn)}</b>}
  </span>)}</span>
}

export function TopHud({ game, go, minimap }: HUDProps & { minimap: RefObject<HTMLCanvasElement | null> }) {
  const p = game.player
  return <>
    <button className="mini-map" aria-label="Peta mini, ketuk untuk berjalan" onPointerDown={e => {
      const el = e.currentTarget
      const pos = localPosition(e.clientX, e.clientY, el)
      game.order(point(pos.x / el.clientWidth * SIZE, pos.y / el.clientHeight * SIZE))
    }}><canvas ref={minimap}/></button>
    <button className="score-button" onClick={() => go('stats')} title="Statistik pertandingan (Tab)" aria-label="Statistik pertandingan">
      <Headshots units={game.heroes.slice(0,5)}/>
      <span className="score-blue">{game.score[0]}</span><span className="timer">{clock(game.time)}</span><span className="score-red">{game.score[1]}</span>
      <Headshots units={game.heroes.slice(5)}/>
    </button>
    <div className="match-tools">
      <button className="gold-button" title="Toko item (I)" aria-label={`Toko item, ${p.gold} gold`} onClick={() => go('shop')}>
        <ShoppingBag/><span>{p.gold}</span><kbd>I</kbd>
      </button>
      <button className="pause-button" title="Jeda (Esc)" aria-label="Jeda" onClick={() => go('pause')}><Pause fill="currentColor"/></button>
      <button className="kda" onClick={() => go('stats')} aria-label="Statistik kill, kematian dan assist"><Sword/>{p.kills}<Skull/>{p.deaths}<Handshake/>{p.assists}</button>
    </div>
    <div className="feed">{game.feed.map(f => <div key={f.victim} style={{opacity: Math.min(1, f.life*2)}}>
      {f.killer! < 0 ? <span>{f.text}</span> : <Portrait id={f.killer!}/>}<Swords color={f.color}/><Portrait id={f.victim!}/>
    </div>)}</div>
    {game.notice && <div className="notice" style={{color: game.notice.color, opacity: Math.min(1, game.notice.life*5)}}>{game.notice.text}</div>}
    {game.practice && <div className="practice-watermark">Latihan</div>}
  </>
}

function Joystick({ game }: { game: Match }) {
  const pointer = useRef<number | null>(null)
  function move(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerId !== pointer.current) return
    const el = e.currentTarget
    const pos = localPosition(e.clientX,e.clientY,el)
    const dx = pos.x - el.clientWidth*.5, dy = pos.y - el.clientHeight*.5
    const r = el.clientWidth*.29
    const d = Math.max(r,Math.hypot(dx,dy))
    game.moveX = dx/d
    game.moveY = dy/d/ISO
  }
  function release(e: PointerEvent<HTMLDivElement>) {
    if (pointer.current !== e.pointerId) return
    pointer.current = null
    game.moveX = game.moveY = 0
  }
  const x = game.moveX, y = game.moveY * ISO, norm = Math.max(1, Math.hypot(x,y))
  return <div className="joystick" role="application" aria-label="Joystick gerak" onPointerDown={e => {
    if (pointer.current !== null) return
    e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); pointer.current = e.pointerId; move(e)
  }} onPointerMove={move} onPointerUp={release} onLostPointerCapture={release} onPointerCancel={release}>
    {['W','D','S','A'].map((k,i) => <span key={k} style={{transform:`rotate(${i*90}deg)`}}><ChevronUp/><kbd style={{transform:`rotate(${-i*90}deg)`}}>{k}</kbd></span>)}
    <div className="stick" style={{transform:`translate(${x/norm*68}%,${y/norm*68}%)`}}><i/></div>
  </div>
}

function Cooldown({ remaining, max }: { remaining: number; max: number }) {
  return <span className="cooldown" style={{ background: `conic-gradient(transparent ${Math.max(0,1-remaining/max)}turn,#000e22de 0)` }}>
    {remaining > 1 ? Math.ceil(remaining) : remaining.toFixed(1)}
  </span>
}

function Blade() {
  return <svg viewBox="0 0 100 100" aria-hidden="true">
    <defs>
      <linearGradient id="edge" x2=".6" y2="1"><stop stopColor="#fff"/><stop offset=".6" stopColor="#b6efff"/><stop offset="1" stopColor="#1687ff"/></linearGradient>
    </defs>
    <g transform="rotate(42 50 50)">
      <path d="M50 1 62 23V57L50 71 38 57V23Z" fill="url(#edge)" stroke="#c1ffff" strokeWidth="2"/>
      <path d="M50 2V65L42 55V26Z" fill="#fff"/>
      <path d="M53 23 58 32V53L53 60Z" fill="#2284ff"/>
      <path d="M28 49 50 65 72 49 66 68 55 74V89L50 96 45 89V74L34 68Z" stroke="#bffaff" fill="url(#edge)" strokeWidth="2"/>
      <path d="M46 68 50 64 54 68 50 74Z" fill="#044cff"/>
    </g>
  </svg>
}

function Powers({ game }: { game: Match }) {
  const p = game.player
  const h = heroes[p.heroId]
  const drag = useRef<{ id: number; index: number; x: number; y: number } | null>(null)
  function begin(e: PointerEvent<HTMLButtonElement>, i: number) {
    e.preventDefault()
    if (!p.alive || drag.current) return
    if (!h.skills[i].reach || (i === 3 && p.level < 4) || p.cds[i] > 0 || h.skills[i].cost > p.mana) {
      game.cast(p,i)
      return
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id:e.pointerId, index:i, ...localPosition(e.clientX,e.clientY,e.currentTarget) }
    game.aim = { index:i, angle:p.face, extent:0, cancel:false }
  }
  function aim(e: PointerEvent<HTMLButtonElement>) {
    const start = drag.current
    if (!start || e.pointerId !== start.id || !game.aim) return
    const at = localPosition(e.clientX, e.clientY, e.currentTarget)
    const dx = at.x - start.x, dy = at.y - start.y
    const d = Math.hypot(dx,dy) / e.currentTarget.clientWidth
    game.aim = { index:start.index, angle:Math.atan2(dy/ISO,dx), extent:d < .16 ? 0 : Math.min(1,d), cancel:d > 2.55 }
  }
  function release(e: PointerEvent<HTMLButtonElement>, cancel = false) {
    const start = drag.current
    if (start?.id !== e.pointerId) return
    drag.current = null
    const target = game.aim
    game.aim = null
    if (!cancel && target && !target.cancel) game.cast(p,start.index,undefined,target.extent > 0 ? target : undefined)
  }
  function lift() { game.holding = false }
  return <div className="powers">
    <button aria-label="Serangan dasar" className={`attack-button ${game.holding ? 'pressed' : ''}`} title="Serangan dasar (Spasi)"
      onPointerDown={e => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); game.basic(); game.holding = true }}
      onPointerUp={lift} onPointerCancel={lift} onLostPointerCapture={lift} onClick={e => { if (!e.detail) game.basic() }}>
      <span><Blade/></span><kbd>Spasi</kbd>
    </button>
    {h.skills.map((s, i) => {
      const lock = i === 3 && p.level < 4
      const cd = p.cds[i]
      return <button key={s.name} className={`power-btn power-${i} ${lock || cd > 0 || p.mana < s.cost ? 'off' : 'available'}`}
        aria-label={`${i === 3 ? 'Ultimate' : `Skill ${i+1}`} ${s.name}`} title={`${keys[i]}: ${s.name} (${s.cost} MP) - ${s.description}`}
        onPointerDown={e => begin(e,i)} onPointerMove={aim} onPointerUp={e => release(e)}
        onPointerCancel={e => release(e,true)} onLostPointerCapture={e => release(e,true)} onClick={e => { if (!e.detail) game.cast(p,i) }}>
        <SkillArt hero={p.heroId} index={i}/>
        {lock ? <span className="lock"><Lock/>Lv. 4</span> : cd > 0 ? <Cooldown remaining={cd} max={game.cooldown(p,s)}/> : p.mana < s.cost && <span className="lock">MP</span>}
        <kbd><b>{keys[i]}</b><i>{i === 3 ? 'Ult' : i+1}</i></kbd>
      </button>
    })}
  </div>
}

export function FloorHud({ game, go }: HUDProps) {
  const p = game.player
  return <>
    <Joystick game={game}/>
    <button className="pilot-hud" title="Build dan toko item" aria-label="Build dan toko" onClick={() => go('shop')}>
      <div className="pilot-image"><Portrait id={p.heroId}/><b>{p.level}</b></div>
      <div className="pilot-bars">
        <div className="hp-bar"><i style={{width:`${100*p.hp/p.maxHp}%`}}/><b>{Math.ceil(p.hp)} / {p.maxHp}</b></div>
        <div className="mp-bar"><i style={{width:`${100*p.mana/p.maxMana}%`}}/><b>{Math.ceil(p.mana)} / {p.maxMana}</b></div>
        <div className="exp-bar"><i style={{width:`${p.level >= 15 ? 100 : 100*p.xp/xpFor(p.level)}%`}}/></div>
        <div className="buffs">
          {p.hidden || p.invisible > 0 ? <span><EyeOff/>Tersembunyi</span> : null}
          {p.shield > 0 && <span><Shield/>{Math.ceil(p.shield)}</span>}
          {p.buff > 0 && <span className="hydra"><Sword/>Hydra {Math.ceil(p.buff)}s</span>}
        </div>
      </div>
    </button>
    <div className="utilities">
      <button className={`utility recall ${p.recall > 0 ? 'channel' : ''}`} onClick={() => game.recall()} title="Kembali ke markas (B)">
        <span><ChevronsUp/><kbd>B</kbd></span>Recall
      </button>
      <button className="utility regen" onClick={() => game.regenerate()} title="Pulihkan HP dan mana (G)">
        <span><Plus/>{p.regenCd > 0 && <Cooldown remaining={p.regenCd} max={game.practice ? 6 : 30}/>}<kbd>G</kbd></span>Regen
      </button>
    </div>
    <Powers game={game}/>
    {game.aim?.cancel && <div className="channel-bar red">Lepaskan untuk batal</div>}
    {p.recall > 0 && <div className="channel-bar">Kembali ke markas<span><i style={{width: `${100-100*p.recall/3}%`}}/></span></div>}
    {!!p.respawn && !p.alive && <div className="respawn">
      <Skull/> Kembali dalam <b>{Math.ceil(p.respawn)}</b> dtk
    </div>}
    {game.cinematic > 0 && <div className="cinematic" style={{'--power': heroes[p.heroId].color, opacity: game.cinematic*1.4} as CSSProperties}/>}
  </>
}