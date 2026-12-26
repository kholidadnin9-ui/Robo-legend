import { textures } from '../art'
import { colors } from './data'
import { backgroundProps, bases, bossIndex, camps, direction, ISO, lanes, offset, point, seeded, SIZE, turretFractions, type Point } from './map'

export type Art = { units: HTMLImageElement; portraits: HTMLImageElement; ground: HTMLCanvasElement; mini: HTMLCanvasElement }
export type Context = CanvasRenderingContext2D
export const PAD = 250
export const WORLD = SIZE + 2 * PAD
export const TAU = Math.PI * 2
let loading: Promise<Art> | undefined

function image(file: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = file
  })
}

export function loadArt() {
  if (!loading) {
    loading = Promise.all(textures.map(image)).then(([units, portraits, floor, grass]) => {
      const ground = buildGround(floor, grass, units)
      return { units, portraits, ground, mini: buildMap(ground) }
    }).catch(error => { loading = undefined; throw error })
  }
  return loading
}

export function circle(ctx: Context, x: number, y: number, r: number) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU)
}

export function line(ctx: Context, path: Point[], color: string | CanvasPattern, width: number) {
  ctx.lineWidth = width
  ctx.strokeStyle = color
  ctx.beginPath()
  for (const p of path) ctx.lineTo(p.x, p.y)
  ctx.stroke()
}

function disc(ctx: Context, radius: number, color: string | CanvasGradient | CanvasPattern) {
  ctx.fillStyle = color
  circle(ctx, 0, 0, radius)
  ctx.fill()
}

function hoop(ctx: Context, radius: number, width: number, color: string, dash: number[] = []) {
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.setLineDash(dash)
  circle(ctx, 0, 0, radius)
  ctx.stroke()
  ctx.setLineDash([])
}

function ringPad(ctx: Context, location: Point, radius: number, color: string, floor: CanvasPattern, core = false) {
  ctx.save()
  ctx.translate(location.x, location.y)
  const r = radius
  ctx.lineCap = 'butt'
  disc(ctx, r + 10, '#0e1c28a9')
  disc(ctx, r, floor)
  const metal = ctx.createLinearGradient(0, -r, 0, r)
  metal.addColorStop(0,'#152837bd'); metal.addColorStop(.49,'#21334ca8'); metal.addColorStop(1,'#0c1b29c4')
  disc(ctx,r,metal)
  hoop(ctx, r - 3, 7, '#121d2d')
  hoop(ctx, r - 6, 3, '#9ba9b8')
  hoop(ctx, r - 12, 8, '#334555')
  hoop(ctx, r - 14, 8, '#718296', [r * .36, 15, 5, 5, 6, 15])
  hoop(ctx, r - 21, 5, '#081022')
  hoop(ctx, r - 26, 4, color, [r * .43, 18])
  hoop(ctx, r * .5, 3, '#050d17bd')
  hoop(ctx, r * .46, 2, '#bcd9dfb0')
  if (core) {
    hoop(ctx, r - 57, 13, '#0e162885', [128, 18, 8, 18])
    hoop(ctx, r - 66, 3, '#bcd3ed92')
    hoop(ctx, r * .77, 5, '#263444', [182, 16])
    hoop(ctx, r * .565, 9, '#131e2b')
    hoop(ctx, r * .57, 4, color, [73, 14, 6, 11])
    for (let i = 0; i < 16; i++) {
      ctx.rotate(TAU / 16)
      ctx.fillStyle = '#0f192ac2'
      ctx.fillRect(-3, r * .575, 6, r * .20)
      ctx.fillStyle = '#a7c3d19f'
      ctx.fillRect(3, r * .577, 2, r * .19)
      ctx.fillStyle = color
      ctx.fillRect(-18, r * .89, 36, 5)
      ctx.fillStyle = '#061520aa'
      ctx.fillRect(-7, r * .81, 14, 12)
      ctx.fillStyle = '#ffd276'
      ctx.fillRect(-4, r * .82, 8, 4)
    }
    ringPad(ctx, point(0,0), 159, color, floor)
  }
  const light = ctx.createRadialGradient(0,0,10,0,0,r)
  light.addColorStop(0, color + '8e'); light.addColorStop(.67, color + '24'); light.addColorStop(1, color + '00')
  disc(ctx,r,light)
  ctx.restore()
}

function river(ctx: Context) {
  const random = seeded(22)
  const path: Point[] = []
  for (let t = -520; t < SIZE + 540; t += 45) {
    const shift = Math.sin(t / 175) * 33 + Math.sin(t / 99) * 8 + random()*9
    path.push(point(t + shift,t - shift))
  }
  ctx.lineJoin = 'round'
  line(ctx,path,'#2b3f37',336)
  line(ctx,path,'#718269',321)
  line(ctx,path,'#0e302f',302)
  line(ctx,path,'#25635c',286)
  line(ctx,path,'#24756f',259)
  line(ctx,path,'#23767c',232)
  for (let n = 0; n < 16; n++) line(ctx,path,'#03526614',226 - n*12)
  for (const p of path) {
    for (let i = 0; i < 43; i++) {
      const bank = i < 21
      const d = (random() > .5 ? 1 : -1) * (bank ? 95 + random()*58 : random()*90)
      const side = offset(p,-Math.PI/4,d)
      const spot = offset(side,Math.PI/4,random()*65)
      ctx.save(); ctx.translate(spot.x,spot.y); ctx.rotate(Math.PI / 4)
      if (bank && Math.abs(d) > 125) {
        const r = 4 + random()*14
        ctx.fillStyle = '#061e2961'; ctx.fillRect(-r, -r*.73, r*2, r*1.6)
        ctx.fillStyle = random() > .5 ? '#577674' : '#385952'
        ctx.fillRect(-r, -r*.8, r*1.75, r*1.23)
        ctx.fillStyle = '#90a592'; ctx.fillRect(-r, -r*.8, r*1.6, 2)
      } else {
        ctx.fillStyle = bank ? '#91fff53a' : '#51e2eb27'
        ctx.fillRect(0,0,9 + random()*32,1 + random()*3)
      }
      ctx.restore()
    }
  }
}

function bridge(ctx: Context, center: Point, angle: number, width: number, floor: CanvasPattern) {
  ctx.save()
  ctx.translate(center.x, center.y); ctx.rotate(angle)
  const w = width / 2
  ctx.fillStyle = '#0e1929'; ctx.fillRect(-208, -w - 24, 416, width + 48)
  ctx.fillStyle = '#637782'; ctx.fillRect(-202, -w - 18, 404, width + 36)
  ctx.fillStyle = floor; ctx.fillRect(-196, -w, 392, width)
  ctx.fillStyle = '#2a485a63'; ctx.fillRect(-196, -w, 392, width)
  for (const side of [-1, 1]) {
    ctx.save(); ctx.scale(1,side)
    ctx.fillStyle = '#0b1b28'; ctx.fillRect(-196, w-21,392,36)
    ctx.fillStyle = '#5a717f'; ctx.fillRect(-196, w-19,392,28)
    ctx.fillStyle = '#2e4459'; ctx.fillRect(-196, w-13,392,19)
    ctx.fillStyle = '#59f8ff'; ctx.fillRect(-192,w-10,384,3)
    for (let j = -2; j <= 2; j++) {
      ctx.fillStyle = '#111f2e'; ctx.fillRect(j*91-14,w-21,28,38)
      ctx.fillStyle = '#92a4ac'; ctx.fillRect(j*91-12,w-19,24,30)
      ctx.fillStyle = '#455469'; ctx.fillRect(j*91-8,w-13,16,19)
      ctx.fillStyle = '#ffbf49'; ctx.fillRect(j*91-6,w-9,12,5)
    }
    ctx.restore()
  }
  hoop(ctx, 101, 5, '#0b1f35bb')
  hoop(ctx, 96, 2, '#84f7f794')
  hoop(ctx, 83, 10, '#233444c4', [56,9])
  hoop(ctx, 53, 3, '#081a2d98')
  ctx.rotate(Math.PI/4)
  ctx.strokeStyle = '#8ae1e395'; ctx.strokeRect(-24,-24,48,48)
  ctx.strokeRect(-17,-17,34,34)
  ctx.restore()
}

function laneSurface(ctx: Context, floor: CanvasPattern) {
  const random = seeded(991)
  for (const [l, lane] of lanes.entries()) {
    const width = l === 1 ? 312 : 272
    ctx.lineJoin = 'round'
    line(ctx,lane.points,'#071f24ac',width + 35)
    line(ctx,lane.points,'#586355',width + 24)
    line(ctx,lane.points,'#152433',width + 15)
    line(ctx,lane.points,'#97a3a6',width + 6)
    line(ctx,lane.points,floor,width)
    line(ctx,lane.points,'#456f851f',width)
    for (const side of [-1,1]) {
      for (let i = 0; i < 9; i++) {
        const path = lane.points.map((p, k) => {
          const a = direction(lane.points[Math.max(0,k-1)], lane.points[Math.min(k+1,lane.points.length-1)])
          return offset(p, a + Math.PI / 2, (width/2 - i*6) * side)
        })
        line(ctx,path,i === 2 ? '#243347cc' : '#07172920', i === 2 ? 14 : 7)
      }
      for (let v = 130; v < lane.length - 85; v += 110) {
        const spot = lane.at(v,side*(width/2-12))
        const angle = direction(spot, lane.at(v+5,side*(width/2-12)))
        const color = colors[v < lane.length*.5 ? 0 : 1]
        ctx.save(); ctx.translate(spot.x,spot.y); ctx.rotate(angle)
        ctx.fillStyle='#0a1828'; ctx.fillRect(-52,-4,103,8)
        ctx.fillStyle=color; ctx.globalAlpha=.76; ctx.fillRect(-43,-2,82,4)
        ctx.globalAlpha=1; ctx.fillStyle='#bad0d2'; ctx.fillRect(-55,-7,4,13)
        for (let i = 0; i < 8; i++) {
          ctx.fillStyle = random() > .5 ? '#8da09b75' : '#2434389e'
          ctx.fillRect(random()*100-50,side*(random()*14+16),random()*12,random()*7)
        }
        ctx.restore()
      }
    }
    for (let v = 575; v < lane.length-450; v += 397) {
      const spot = lane.at(v)
      const angle = direction(spot, lane.at(v+5))
      ctx.save(); ctx.translate(spot.x, spot.y); ctx.rotate(angle+(v > lane.length/2 ? Math.PI : 0))
      for (let i = 0; i < 2; i++) {
        ctx.translate(17,0)
        line(ctx,[point(-13,-25), point(0,0), point(-13,25)],'#10233684',9)
        line(ctx,[point(-15,-25), point(-2,0), point(-15,25)],'#afcccc9e',4)
      }
      ctx.restore()
    }
    bridge(ctx, lane.at(lane.length / 2), -Math.PI/4, width, floor)
    for (const team of [0,1]) {
      for (const amt of turretFractions) ringPad(ctx,lane.at(lane.length * (team ? 1 - amt : amt)),95,colors[team],floor)
    }
  }
}

// Bake the expensive lighting, bridges and lane trim once. Sprites and water remain live.
function buildGround(floor: HTMLImageElement, grass: HTMLImageElement, units: HTMLImageElement) {
  const canvas = document.createElement('canvas')
  const scale = window.innerHeight * window.innerWidth < 610000 ? .62 : .85
  canvas.width = Math.round(WORLD * scale)
  canvas.height = Math.round(WORLD * scale * ISO)
  const ctx = canvas.getContext('2d', {alpha: false})!
  ctx.scale(scale,scale*ISO); ctx.translate(PAD,PAD)
  ctx.fillStyle = ctx.createPattern(grass,'repeat')!
  ctx.fillRect(-PAD,-PAD,WORLD,WORLD)
  ctx.fillStyle = '#00476930'; ctx.fillRect(-PAD,-PAD,WORLD,WORLD)
  const tile = ctx.createPattern(floor,'repeat')!
  tile.setTransform(new DOMMatrix().rotate(45))
  const random = seeded(762)
  for (let i = 0; i < 65; i++) {
    const x = random()*SIZE, y = random()*SIZE, r = 150 + random()*420
    const g = ctx.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0, i % 3 ? '#08192f5c' : '#91ff9d4f'); g.addColorStop(1,'#09433400')
    ctx.fillStyle = g; ctx.fillRect(x-r,y-r,r*2,r*2)
  }
  for (const p of camps) {
    const a = lanes[1].at(lanes[1].progress(p))
    ctx.lineCap = 'round'
    for (let w=0;w<8;w++) line(ctx,[p,a],'#a0ac8614',155-w*12)
  }
  river(ctx)
  for (const [i,p] of camps.entries()) {
    if (i >= 4) ringPad(ctx,p,i === bossIndex ? 216 : 172, i === bossIndex ? '#b957fa' : '#ff9d46',tile)
    else {
      ctx.save(); ctx.translate(p.x,p.y); disc(ctx,138,'#44322b90')
      hoop(ctx,138,6,'#8c8d6d',[85,6]); hoop(ctx,126,4,'#cacc978b',[65,14]); ctx.restore()
    }
  }
  laneSurface(ctx,tile)
  bases.forEach((p,i) => ringPad(ctx,p,457,colors[i],tile,true))
  ctx.scale(1,1/ISO)
  for (const { x, y, sprite, size, flip } of backgroundProps) {
    ctx.save(); ctx.translate(x,y*ISO); if (flip) ctx.scale(-1,1)
    ctx.fillStyle = '#03152d67'; ctx.beginPath(); ctx.ellipse(0,0,size*.47,size*.17,0,0,TAU); ctx.fill()
    ctx.drawImage(units,(sprite%8)*256,Math.floor(sprite/8)*256,256,256,-size/2,-size*.82,size,size)
    ctx.restore()
  }
  return canvas
}

function buildMap(ground: HTMLCanvasElement) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 400
  const ctx = canvas.getContext('2d')!
  ctx.scale(400/SIZE,400/SIZE)
  ctx.drawImage(ground, -PAD, -PAD, WORLD, WORLD)
  ctx.fillStyle = '#06182f95'; ctx.fillRect(0,0,SIZE,SIZE)
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'
  line(ctx,[point(0,0), point(SIZE,SIZE)],'#3392bb6e',216)
  for (const route of lanes) {
    line(ctx, route.points,'#061629db',241)
    line(ctx, route.points,'#90adb982',118)
  }
  return canvas
}