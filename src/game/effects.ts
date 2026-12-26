import { heroes } from './data'
import type { Fx, Match } from './match'
import { ISO, offset, type Point } from './map'
import { TAU, type Context } from './terrain'
import type { Unit } from './unit'

export function glow(ctx: Context, x: number, y: number, width: number, height: number, color: string, opacity = 1) {
  ctx.save()
  ctx.translate(x,y); ctx.scale(width, height); ctx.globalAlpha *= opacity
  const g = ctx.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0, color); g.addColorStop(.35, color+'a9'); g.addColorStop(1,color+'00')
  ctx.fillStyle = g; ctx.fillRect(-1,-1,2,2)
  ctx.restore()
}

export function ring(ctx: Context, x: number, y: number, radius: number, stroke: string, width: number, fill?: string) {
  ctx.beginPath(); ctx.ellipse(x, y, radius, radius*ISO, 0, 0, TAU)
  if (fill) { ctx.fillStyle = fill; ctx.fill() }
  ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke()
}

function ray(ctx: Context, dx: number, dy: number, color: string, size: number) {
  ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(dx,dy)
  ctx.lineCap = 'round'
  ctx.strokeStyle = color+'3c'; ctx.lineWidth = size * 2.5; ctx.stroke()
  ctx.strokeStyle = color+'ae'; ctx.lineWidth = size * 1.34; ctx.stroke()
  ctx.strokeStyle = color; ctx.lineWidth = size * .93; ctx.stroke()
  ctx.strokeStyle = '#efffff'; ctx.lineWidth = Math.max(1.8,size*.42); ctx.stroke()
}

function plasma(ctx: Context, dx: number, dy: number, color: string, size: number, t: number) {
  const length = Math.hypot(dx,dy)
  const radius = size * (.78 + .22*Math.sin(t*11))
  ctx.rotate(Math.atan2(dy,dx))
  const energy = ctx.createLinearGradient(0,-radius,0,radius)
  energy.addColorStop(0, color+'00'); energy.addColorStop(.34, color+'a2')
  energy.addColorStop(.44, color); energy.addColorStop(.49,'#ffffff')
  energy.addColorStop(.52,'#ffffff'); energy.addColorStop(.56,color)
  energy.addColorStop(.67, color+'9c'); energy.addColorStop(1,color+'00')
  ctx.fillStyle=energy
  ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(length*.12,-radius); ctx.lineTo(length,-radius)
  ctx.lineTo(length,radius); ctx.lineTo(length*.12,radius); ctx.closePath(); ctx.fill()
  ctx.lineCap='round'
  for (let i=0; i<18; i++) {
    const x = ((i*.723 + t*1.36)%1)*length
    const h = radius*(i%2 ? 1 : -1)*(.22+(i*.921)%1)
    ctx.beginPath(); ctx.moveTo(x,h*.8); ctx.lineTo(Math.min(length, x + length*.16),h)
    ctx.lineWidth = (i%3)+1; ctx.strokeStyle = i%3 ? color+'c1' : '#edffff'; ctx.stroke()
  }
  glow(ctx,0,0,radius,radius,'#ffffff')
  glow(ctx,length,0,radius*.83,radius,color,.85)
}

export function drawShots(ctx: Context, game: Match, visible: (p: Point) => boolean) {
  for (const s of game.shots) {
    if (!visible(s)) continue
    ctx.save()
    const size = s.from.soldier ? 4.5 : s.from.structure ? 10 : 7.5
    ctx.translate(s.x,s.y*ISO); ctx.rotate(Math.atan2(Math.sin(s.heading)*ISO, Math.cos(s.heading)))
    glow(ctx,0,0, size*4.3, size*3.3, s.color, .72)
    ray(ctx,-size*4.5,0,s.color,size*.79)
    ctx.fillStyle = '#e3ffff'; ctx.beginPath(); ctx.arc(0,0,size*.7,0,TAU); ctx.fill()
    ctx.restore()
  }
}

export function zoneIndicators(ctx: Context, g: Match) {
  for (const z of g.zones) {
    const r = z.skill.radius
    const color = z.source.team === g.player.team ? z.color : '#ff4350'
    const t = z.duration ? (1-z.next/z.duration) : 1
    ring(ctx,z.x,z.y*ISO,r,color,2.6,color+'40')
    ring(ctx,z.x,z.y*ISO,r*t,color+'ad',5)
  }
  const aim = g.aim
  if (!aim) return
  const u = g.player, spell = heroes[u.heroId].skills[aim.index]
  const color = aim.cancel ? '#ff5757' : '#6dffff'
  const angle = aim.extent ? aim.angle : u.face
  const blast = spell.kind === 'blast'
  const reach = spell.reach * (blast && aim.extent ? aim.extent : 1)
  const target = offset(u,angle,reach)
  ring(ctx,u.x,u.y*ISO,spell.reach,color+'b5',2,color+'13')
  if (blast) {
    ring(ctx,target.x,target.y*ISO,spell.radius,color,3,color+'5a')
    ring(ctx,target.x,target.y*ISO,spell.radius*.86,'#efffff',1.5)
  }
  ctx.save(); ctx.translate(u.x,u.y*ISO);ctx.scale(1,ISO);ctx.rotate(angle)
  if (!blast) {
    ctx.fillStyle=color+'37'; ctx.fillRect(0,-spell.radius,reach,spell.radius*2)
    ctx.strokeStyle=color; ctx.lineWidth=2.5; ctx.strokeRect(0,-spell.radius,reach,spell.radius*2)
  }
  ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(reach,0); ctx.moveTo(reach-24,-16); ctx.lineTo(reach,0); ctx.lineTo(reach-24,16)
  ctx.lineWidth=4; ctx.strokeStyle=color; ctx.stroke(); ctx.restore()
}

export function shield(ctx: Context, u: Unit, t: number, detail: boolean) {
  const x = u.x, y = u.y*ISO - 39, radius = u.size * .68
  const color = heroes[u.heroId].color
  const grad = ctx.createLinearGradient(x-radius,y,x+radius,y)
  grad.addColorStop(0,color+'b8'); grad.addColorStop(.25,color+'0b')
  grad.addColorStop(.76,color+'1b'); grad.addColorStop(1,color+'bc')
  ctx.save()
  ctx.beginPath(); ctx.arc(x,y,radius,0,TAU)
  ctx.fillStyle = grad; ctx.fill()
  ctx.strokeStyle = '#c6f9ff'; ctx.lineWidth = 1.8; ctx.stroke()
  if (detail) {
    ctx.clip(); ctx.globalAlpha = .47; ctx.strokeStyle = color; ctx.lineWidth = 1.3
    const phase = (t % 2)*18
    ctx.beginPath()
    for (let i = -3; i < 4; i++) {
      for (let j = -4; j <= 3; j++) {
        const xx = x + i*30, yy = y + j*35 + (i%2)*17 + phase
        ctx.moveTo(xx-20,yy); ctx.lineTo(xx-10, yy-17); ctx.lineTo(xx+10,yy-17); ctx.lineTo(xx+20,yy)
      }
    }
    ctx.stroke()
  }
  ctx.restore()
}

function drawParticles(ctx: Context, color: string, radius: number, t: number, count: number) {
  ctx.lineCap = 'round'
  for (let i = 0; i < count; i++) {
    const a = i*2.399 + radius
    const k = .53 + ((i*23.819)%1)*.66, reach = k*radius*(.2 + t*.94)
    const dx = Math.cos(a)*reach, dy = Math.sin(a)*reach*ISO - t*(1-t)*(i%4)*28
    ctx.lineWidth = (1-t) * (2 + i%5) + .47
    ctx.strokeStyle = i%3 ? color : '#feffff'
    ctx.beginPath(); ctx.moveTo(dx*.77,dy*.77); ctx.lineTo(dx,dy); ctx.stroke()
  }
}

export function paintEffect(ctx: Context, f: Fx, detail: boolean) {
  const t = 1 - f.life / f.total, a = 1 - t, r = f.radius, c = f.color
  ctx.save(); ctx.translate(f.x,f.y*ISO)
  ctx.globalAlpha = Math.min(1, a*2)
  if (f.kind === 'text') {
    ctx.font = `800 ${r * (1 + .18 * Math.sin(Math.PI*Math.min(1,t*3)))}px "Exo 2", sans-serif`
    ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 4
    ctx.strokeStyle = '#040c1be6'; ctx.fillStyle = c
    const y = -45 * Math.sqrt(t)
    ctx.strokeText(f.label!,0,y); ctx.fillText(f.label!,0,y)
  } else if (f.kind === 'slash') {
    ctx.translate(0,-32); ctx.scale(1,ISO); ctx.rotate(f.angle-1.96+3.18*t)
    ctx.lineCap = 'round'
    const reach = r * (.7 + .38*Math.sin(t*3.14))
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.arc(0,0,reach-i*6,-1.55,1)
      ctx.strokeStyle = i ? c + ['','bd','84','40','1f'][i] : '#eeffff'
      ctx.lineWidth = i ? 9 : 4
      ctx.stroke()
    }
  } else if (f.kind === 'burst' || f.kind === 'impact') {
    const burst = f.kind === 'burst'
    ctx.globalAlpha = a
    glow(ctx,0,-r*.11,r*(.84+t*.7), r*(.81+t*.47),c)
    glow(ctx,0,-r*.12,r*a*.67,r*a*.87,'#ffffff')
    if (burst && f.total > .7) {
      ctx.globalAlpha *= a
      ray(ctx,68,-790,c,61*a)
      glow(ctx,0,0,r*1.5,18,'#f4feff')
    }
    if (burst || detail) drawParticles(ctx,c,r,t,burst && detail ? 34 : 8)
  } else if (f.kind === 'shock' || f.kind === 'move') {
    const radius = r * (f.kind === 'shock' ? (.15 + .96*(1-a*a)) : 1 - t*.77)
    ring(ctx,0,0,radius,c+'73',10*a+1,c+'33')
    ring(ctx,0,0,radius*.98,'#efffff',3*a+.2)
    ring(ctx,0,0,radius*.9,c,4*a+.4)
  } else if (f.kind === 'beam' || f.kind === 'dash') {
    ctx.translate(0,-44)
    const dx = f.to!.x - f.x, dy = (f.to!.y - f.y)*ISO
    ctx.globalAlpha = Math.min(1,a*1.6)
    if (f.kind === 'beam') {
      plasma(ctx,dx,dy,c,r*(.54+Math.sin(t*Math.PI)*.63),t)
    } else {
      ctx.globalAlpha *= .72
      for (let i = -2; i <= 2; i++) {
        ctx.save(); ctx.translate(Math.sin(f.angle)*i*14, -Math.cos(f.angle)*i*14)
        const k = 1 - Math.abs(i) * .1
        ray(ctx,dx*k,dy*k,c,11*a); ctx.restore()
      }
    }
  } else if (f.kind === 'rise') {
    const g = ctx.createLinearGradient(0,0,0,-170)
    g.addColorStop(0,c+'b0'); g.addColorStop(1,c+'00'); ctx.fillStyle = g
    for (let i = 0; i < 10; i++) ctx.fillRect((i-5)*r*.2, 0, r*.14,-(96+(i*37)%73)*(1-a*a))
    ring(ctx,0,-t*115,r*.82,c,3)
    ring(ctx,0,0,r,c,5,c+'37')
  }
  ctx.restore()
}