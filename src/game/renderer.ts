import { colors, heroes } from './data'
import { drawShots, glow, paintEffect, ring, shield, zoneIndicators } from './effects'
import { clamp, distance, fieldProps, ISO, point, SIZE, type Point, type Prop } from './map'
import type { Match } from './match'
import type { Options } from './profile'
import { circle, PAD, TAU, WORLD, type Art, type Context } from './terrain'
import { Unit } from './unit'

function sprite(ctx: Context, atlas: HTMLImageElement, id: number, size: number, gait = 0) {
  const x = (id%8)*256, y = Math.floor(id/8)*256
  if (gait === 0) {
    ctx.drawImage(atlas,x,y,256,256,-size*.5,-size,size,size)
    return
  }
  // Keep the waist together as the feet swing in opposite directions.
  ctx.drawImage(atlas,x,y,256,193,-size*.5,-size,size,size*193/256)
  for (let leg=0;leg<2;leg++) {
    const stride = leg ? gait : -gait
    ctx.save(); ctx.translate(0,-size*.25); ctx.transform(1,0,stride*.19,1+stride*.13,0,0)
    ctx.drawImage(atlas,x+128*leg,y+192,128,64,leg ? 0 : -size*.5,0,size*.5,size*.25)
    ctx.restore()
  }
}

function drawProp(ctx: Context, atlas: HTMLImageElement, obj: Prop, player: Unit, t: number) {
  const { x, y, sprite: id, size } = obj
  ctx.save(); ctx.translate(x,y*ISO)
  if (id === 34) ctx.transform(1,0,Math.sin(t*2.6 + x*.004)*.043,1,0,0)
  const nearby = Math.abs(player.x-x) < size*.54 && Math.abs(player.y-y+size*.2) < size*.73
  if (nearby) ctx.globalAlpha = id === 34 ? .47 : .41
  if (obj.flip) ctx.scale(-1,1)
  ctx.translate(0,size*.18)
  glow(ctx,0,-size*.12,size*.68,size*.27,'#011713',.85)
  sprite(ctx,atlas,id,size)
  if (id === 37 || id === 33) glow(ctx,0,-size*.41,size*.37,size*.4,id === 37 ? '#bf43ff' : '#00faff', .16+.1*Math.sin(t*2))
  ctx.restore()
}

function selection(ctx: Context, x: number, y: number, radius: number, color: string, time: number) {
  ctx.save(); ctx.translate(x,y); ctx.scale(1,ISO)
  circle(ctx,0,0,radius); ctx.strokeStyle = color + '8c'; ctx.lineWidth = 2; ctx.stroke()
  ctx.rotate(time * .8)
  for (let i = 0; i < 3; i++) {
    ctx.rotate(TAU/3)
    ctx.beginPath(); ctx.arc(0,0,radius,0,1.4); ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.stroke()
    ctx.beginPath(); ctx.arc(0,0,radius - 5,.16,1.4); ctx.lineWidth = 1.6; ctx.strokeStyle = '#e1fcff'; ctx.stroke()
  }
  ctx.restore()
}

function underlays(ctx: Context, g: Match, units: Unit[]) {
  const p = g.player
  for (const u of units) {
    const y = u.y * ISO
    const color = colors[u.team]
    if (u.structure && u.team !== p.team && distance(p,u) < u.range + 330) {
      const alert = u.target === p && p.alive && g.within(u,p)
      ctx.setLineDash([20,8]); ring(ctx,u.x,y,u.range, alert ? '#ff2935' : '#ff6768c4',alert ? 4 : 2.4,alert ? '#ff0a1b37' : '#fa4a5319'); ctx.setLineDash([])
      if (alert) {
        ctx.beginPath(); ctx.moveTo(u.x,y-95); ctx.lineTo(p.x,p.y*ISO-35)
        ctx.strokeStyle = '#ff5a6a98'; ctx.lineWidth = 2; ctx.stroke()
      }
    }
    if (u === p) {
      if (g.holding || g.tracking) ring(ctx,p.x,y,p.range,'#77e7ff99',1.8,'#71d9ff10')
      selection(ctx,p.x,y,54,'#53edff',g.time)
      glow(ctx,p.x,y,69,48,'#08abff',.6)
      ctx.save(); ctx.translate(p.x,y); ctx.scale(1,ISO); ctx.rotate(u.face)
      ctx.beginPath(); ctx.moveTo(69,0); ctx.lineTo(56,-9); ctx.lineTo(56,9)
      ctx.fillStyle = '#a8faff'; ctx.fill(); ctx.restore()
    } else if (u.hero) {
      glow(ctx,u.x,y,60,41,color,.44)
      ring(ctx,u.x,y,39,color+'b3',2.5,color+'30')
    }
    if (u === g.tracking) selection(ctx,u.x, y, u.radius+16, '#ffb24b',-g.time*1.8)
    if (u.recall > 0 || u.regen > 0) {
      const col = u.recall > 0 ? '#74dbff' : '#67ffad'
      selection(ctx,u.x,y,u.recall ? 81 : 59,col,-g.time*4)
      glow(ctx,u.x,y-36,70,101,col,.48)
    }
    if (u.structure) {
      glow(ctx,u.x,y,u.radius*2.4,u.radius*1.72,color,.31)
      if (u.kind === 'core') selection(ctx,u.x,y,121,color,g.time*.58)
    }
  }
  if (g.destination) {
    const x = g.destination.x, y = g.destination.y*ISO
    ring(ctx,x,y,16+Math.sin(g.time*6)*5,'#9ffbff',2,'#21b8ff65')
    ring(ctx,x,y,5,'#ffffff',1,'#ffffff')
  }
  zoneIndicators(ctx,g)
}

function drawBody(ctx: Context, art: Art, g: Match, u: Unit, detail: boolean) {
  const { x, size, face } = u, y = u.y*ISO
  const direction = Math.cos(face) < 0 ? -1 : 1
  const walk = u.walking ? Math.sin(u.stride) : 0
  const hit = u.swing > 0 ? Math.max(0,Math.sin(Math.PI * u.swing/.32)) : 0
  const float = u.hero && u.heroId%5 === 3
  const bob = u.structure ? 0 : float ? 5 + Math.sin(g.time*3.5 + u.heroId)*3 : Math.abs(walk)*4
  const melee = u.range < 200
  const thrust = hit * (melee ? 18 : -5)
  const stamp = u.hero && Math.sin(face) < -.08 ? u.sprite + 10 : u.sprite
  ctx.save()
  glow(ctx,x,y+2,size*.63,size*.23,'#000718',.91)
  if (u.hidden || u.invisible > 0) ctx.globalAlpha = .52
  if (!u.structure && !u.soldier && (u.haste > 0 || (u.walking && u.hero))) {
    const color = heroes[u.heroId]?.color || colors[u.team]
    for (let i = 0; i < 2; i++) {
      const px = x-Math.cos(face)*(21+i*18), py = y-Math.sin(face)*ISO*(21+i*18)
      glow(ctx,px,py-10,18,10,color,.55-i*.19)
    }
  }
  ctx.translate(x + Math.cos(face)*thrust, y + size*.14 - bob + Math.sin(face)*thrust*ISO)
  if (!u.structure) {
    if (u.hero || u.kind === 'melee') ctx.scale(direction,1)
    else ctx.scale(-direction,1)
    const breathe = u.hero ? Math.sin(g.time*3.15 + u.heroId) * .014 : 0
    ctx.rotate((melee ? hit*.18 : -.052*hit) + walk*.047)
    ctx.scale(1 + .02*walk, 1 + breathe - .036*Math.abs(walk) - (u.stun > 0 ? .07 : 0))
  } else if (u.kind === 'turret') ctx.scale(direction, 1 - hit*.042)
  const gait = !float && (u.hero || u.kind === 'melee') ? walk : 0
  sprite(ctx,art.units,stamp,size,gait)
  if (u.flash > .02) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = u.flash*4.5
    sprite(ctx,art.units,stamp,size,gait); ctx.restore()
  }
  if (u.structure) {
    const col = colors[u.team], core = u.kind === 'core'
    const px = core ? 0 : size*.255, py = core ? -size*.697 : -size*.695
    const intensity = Math.sin(g.time*3) * .14 + .52
    ctx.globalCompositeOperation = 'lighter'
    glow(ctx,px,py, core ? 84 : 28, core ? 78 : 26,col,intensity)
    if (core) {
      glow(ctx,0,py,99,5,'#c1ffff',intensity)
      const beam = ctx.createLinearGradient(0,py,0,py-280)
      beam.addColorStop(0,col+'59'); beam.addColorStop(1,col+'00')
      ctx.fillStyle=beam; ctx.fillRect(-13,py-280,26,280)
      for (let i = 0; i < 15; i++) {
        ctx.fillStyle = '#ebffffb8'
        const d = (g.time*66 + i*99.3) % 228
        ctx.fillRect(66*Math.sin(i*41 + g.time), -40-d, 2, 7)
      }
    }
  }
  ctx.restore()
  if (u.shield > 0 || u.invulnerable > 0) shield(ctx,u,g.time,detail)
  if (u.stun > 0 || u.regen > 0 || u.recall > 0) {
    ctx.save()
    const stun = u.stun > 0
    const color = stun ? '#ffe156' : u.recall > 0 ? '#a9faff' : '#7bffac'
    if (stun) ring(ctx,x,y-size*.94,28,color,1.7)
    ctx.fillStyle = color
    for (let i = 0; i < 6; i++) {
      const a = g.time * 4 + i/6*TAU
      const px = x + Math.cos(a)*(stun ? 28 : 55)
      const py = y - (stun ? size*.94 + Math.sin(a)*20 : (g.time*89+i*55)%127)
      if (stun) ctx.fillRect(px-3,py-3,7,7)
      else if (u.recall) ctx.fillRect(px-1,py-13,3,26)
      else { ctx.fillRect(px-1.5,py-6,3,12); ctx.fillRect(px-6,py-1.5,12,3) }
    }
    ctx.restore()
  }
}

function label(ctx: Context,text: string,x: number,y: number,color: string,size: number) {
  ctx.lineJoin = 'round'; ctx.font = `800 ${size}px "Exo 2", sans-serif`; ctx.textAlign='center'
  ctx.lineWidth = 3.6; ctx.strokeStyle = '#030c16f5'; ctx.strokeText(text,x,y)
  ctx.fillStyle = color; ctx.fillText(text,x,y)
}

function drawHealth(ctx: Context, u: Unit, y: number, player: Unit, pilot: string) {
  const self = u === player
  const col = self ? '#51f18a' : colors[u.team]
  const width = u.hero ? 100 : u.soldier ? 42 : u.size * .79
  const start = Math.round(u.x - width*.5)
  const ht = u.soldier ? 4.6 : 8
  const mpH = u.hero ? 5 : 0
  const x = start + width*.5
  ctx.fillStyle = '#061526f5'
  ctx.fillRect(start-2,y-2,width+4,ht+4+mpH)
  ctx.fillStyle = '#391729'; ctx.fillRect(start,y,width,ht)
  const hp = width*u.hp/u.maxHp
  ctx.fillStyle=col; ctx.fillRect(start,y,hp,ht)
  ctx.fillStyle='#fbffff65'; ctx.fillRect(start,y,hp,ht*.35)
  if (!u.soldier) {
    ctx.fillStyle='#05163475'
    for (let j = 1; j < 10; j++) ctx.fillRect(start + width*j*.1,y,1,ht)
  }
  if (u.shield > 0) { ctx.fillStyle='#ddffff'; ctx.fillRect(start,y,Math.min(width,width*u.shield/u.maxHp),ht*.6) }
  if (u.hero) {
    ctx.fillStyle='#309fff'; ctx.fillRect(start,y+ht+1,width*u.mana/u.maxMana,4)
    circle(ctx,start-4,y+6.5,12.8)
    ctx.fillStyle='#041426'; ctx.fill(); ctx.strokeStyle= self ? '#ffce54' : col; ctx.lineWidth=2; ctx.stroke()
    label(ctx,`${u.level}`,start-4,y+11.5, '#ffffff',14)
    label(ctx,self ? pilot : u.name,x,y-7,self ? '#fff8c9' : '#eef6ff',14.4)
    if (self) {
      ctx.beginPath(); ctx.moveTo(x-7,y-32); ctx.lineTo(x+7,y-32); ctx.lineTo(x,y-24); ctx.closePath()
      ctx.fillStyle='#ffcf34'; ctx.strokeStyle='#322212'; ctx.lineWidth=2; ctx.stroke(); ctx.fill()
    }
  } else if (u.team === 2 || u.structure && u.hp < u.maxHp) {
    label(ctx,u.structure ? `${Math.ceil(u.hp)}` : u.name,x,y-6,'#ffffff',14)
  }
}

function bars(ctx: Context, g: Match, pilot: string, units: Unit[]) {
  const places: Point[] = []
  units.sort((a,b) => b.y - a.y)
  for (const u of units) {
    if (u.soldier && u.hp === u.maxHp) continue
    let y = Math.round(u.y*ISO - u.size*.85 - (u.hero ? 24 : 12))
    if (u.hero) {
      // Split stacked nameplates without moving their ground anchors.
      for (let j=0; j<4; j++) {
        if (!places.some(p => Math.abs(p.x-u.x)<117 && Math.abs(p.y-y)<35)) break
        y -= 38
      }
      places.push({x:u.x,y})
    }
    drawHealth(ctx,u,y,g.player,pilot)
  }
}

export class Renderer {
  private ctx: Context
  private mini: Context
  private art: Art
  private left = 0
  private top = 0
  private width = 0
  private height = 0
  private zoom = 1
  private lastMap = -1
  private quality = 0

  constructor(canvas: HTMLCanvasElement, minimap: HTMLCanvasElement, art: Art) {
    this.ctx = canvas.getContext('2d', { alpha: false })!
    this.mini = minimap.getContext('2d')!
    this.mini.canvas.width = this.mini.canvas.height = 398
    this.art = art
  }

  resize(detail: boolean) {
    const canvas = this.ctx.canvas
    const ratio = Math.min(window.devicePixelRatio, detail ? 1.72 : 1.2)
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1
    this.quality = ratio
    canvas.width = Math.round(w*ratio)
    canvas.height = Math.round(h*ratio)
    this.zoom = Math.max(w/1940, Math.min(w/1240, h/782))
    this.width = w/this.zoom
    this.height = h/this.zoom
  }

  world(x: number, y: number) { return point(this.left+x/this.zoom, (this.top+y/this.zoom)/ISO) }

  pick(g: Match, pos: Point) {
    let nearest: Unit | null = null, best = Infinity
    for (const u of g.units) {
      if (!u.alive || u.team === g.player.team || !g.visibleTo(g.player.team,u)) continue
      const d = Math.hypot(u.x-pos.x,(u.y-pos.y)*ISO-u.size*.36)
      if (d < Math.max(u.size*.6,47) && d < best) { nearest = u; best = d }
    }
    return nearest
  }

  private visible = (p: Point) => p.x > this.left - 230 && p.x < this.left+this.width+230 &&
    p.y*ISO > this.top - 190 && p.y*ISO < this.top + this.height+341

  paint(g: Match, pilot: string, options: Options) {
    if (!this.width) this.resize(options.detail)
    const ctx = this.ctx, p = g.player, z = this.zoom * this.quality
    this.left = clamp(p.x-this.width/2,-PAD+5,SIZE+PAD-5-this.width)
    this.top = clamp(p.y*ISO-this.height/2-37,-PAD*ISO+5,(SIZE+PAD)*ISO-5-this.height)
    if (g.shake > 0 && options.shake) {
      this.left += g.shake*Math.sin(g.time*123)
      this.top += g.shake*Math.cos(g.time*142)
    }
    ctx.setTransform(z,0,0,z,-this.left*z,-this.top*z)
    const terrain = this.art.ground
    const sx = terrain.width/WORLD, sy = terrain.height/(WORLD*ISO)
    ctx.drawImage(terrain,(this.left+PAD)*sx,(this.top+PAD*ISO)*sy,this.width*sx,this.height*sy,
      this.left,this.top,this.width,this.height)
    const visible = g.units.filter(u => u.alive && this.visible(u) && g.visibleTo(p.team,u))
    if (options.detail) this.ambience(ctx,g.time)
    underlays(ctx,g,visible)
    const stack: (Unit | Prop)[] = fieldProps.filter(this.visible)
    stack.push(...visible)
    stack.sort((a,b) => a.y-b.y)
    for (const obj of stack) {
      if (obj instanceof Unit) drawBody(ctx,this.art,g,obj,options.detail)
      else drawProp(ctx,this.art.units,obj,p,g.time)
    }
    drawShots(ctx,g,this.visible)
    for (const fx of g.fx) if (fx.kind !== 'text') paintEffect(ctx,fx,options.detail)
    bars(ctx,g,pilot,visible)
    for (const fx of g.fx) if (fx.kind === 'text') paintEffect(ctx,fx,options.detail)
    if (g.time - this.lastMap >= .064 || g.done) { this.drawMap(g); this.lastMap = g.time }
  }

  private ambience(ctx: Context, t: number) {
    ctx.save()
    for (let i = 0; i < 160; i++) {
      const spot = (i*116.79 + (t*38)%1120) % SIZE
      const x = spot + 85*Math.cos(i*3.234)
      if (x < this.left || x > this.left + this.width || Math.abs(x-2100)<154 || x<770 || x>3470) continue
      const y = (2*spot - x)*ISO
      ctx.strokeStyle = '#82f8ff69'; ctx.lineWidth = 1 + Math.sin(t*2+i)
      ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x+13,y+10); ctx.stroke()
    }
    for (let i = 0; i < 90; i++) {
      const x = this.left + (i*277.344 + t*18) % this.width
      const y = this.top + this.height - (i*135.41+t*32) % this.height
      ctx.globalAlpha = (Math.sin(t + i)+1)*.4
      ctx.fillStyle = i%3 ? '#bff9ff' : '#ffcd52'
      ctx.fillRect(x,y, i%2 + 1, 3)
    }
    ctx.restore()
  }

  private drawMap(g: Match) {
    const ctx = this.mini, size = ctx.canvas.width, k = size / SIZE
    ctx.drawImage(this.art.mini,0,0,size,size)
    ctx.lineWidth = 2; ctx.strokeStyle='#a5ddffb1'
    ctx.strokeRect(this.left*k,this.top*k/ISO,this.width*k,this.height*k/ISO)
    for (const u of g.units) {
      if (!u.alive || u.hero) continue
      const x = u.x*k,y = u.y*k
      ctx.fillStyle = u.kind === 'boss' ? '#d189ff' : colors[u.team]
      if (u.structure) {
        if (g.time - u.lastHurt < 2) {
          circle(ctx,x,y,22+Math.sin(g.time*9)*6)
          ctx.strokeStyle='#ffde75'; ctx.lineWidth=3.2; ctx.stroke()
        }
        const r = u.kind === 'core' ? 17 : 9
        ctx.save(); ctx.translate(x,y); ctx.rotate(Math.PI/4)
        ctx.lineWidth=4; ctx.strokeStyle='#00162f'; ctx.strokeRect(-r,-r,r*2,r*2)
        ctx.fillRect(-r,-r,r*2,r*2); ctx.restore()
        ctx.fillStyle = '#fff'; ctx.fillRect(x-3,y-3,6,6)
      } else {
        circle(ctx,x,y, u.soldier ? 4.3 : u.kind === 'boss' ? 13 : 6.5); ctx.fill()
      }
    }
    const drawHero = (u: Unit) => {
      const x = u.x*k, y = u.y*k, id = u.heroId, r = u === g.player ? 20 : 16
      const side = this.art.portraits.width/5
      ctx.save(); circle(ctx,x,y,r)
      ctx.strokeStyle = '#071529'; ctx.lineWidth = 9; ctx.stroke()
      ctx.strokeStyle = u === g.player ? '#ffea5f' : colors[u.team]; ctx.lineWidth = 6; ctx.stroke()
      ctx.clip()
      ctx.drawImage(this.art.portraits,side*(id%5),id<5?0:side,side,side,x-r,y-r,r*2,r*2)
      ctx.restore()
    }
    for (const u of g.heroes) if (u !== g.player && u.alive && g.visibleTo(g.player.team,u)) drawHero(u)
    if (g.player.alive) drawHero(g.player)
    if (g.destination) { circle(ctx,g.destination.x*k,g.destination.y*k,8); ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke() }
  }
}