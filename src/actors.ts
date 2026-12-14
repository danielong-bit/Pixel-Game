import {
  computeTempleAtmosphere,
  computeBuddhaDrawRect,
  getTempleStageConfig,
  removeBuddhaBlackBackground,
} from './templeStageLogic'
import { loadImage, surface, type Field } from './space'
import { rooms, type Point, type View } from './town'
import { measures, faces, seals, type Save } from './story'

const paths = ['4dir_front', '4dir_back', '4dir_side', '8dir_front_diag', '8dir_back_diag']
const sprites: HTMLImageElement[] = []
const statues: HTMLCanvasElement[] = []
let cat: HTMLImageElement, catNormal: HTMLImageElement
export async function cast() {
  const files = paths.flatMap((name) =>
    ['', '_normal'].map((s) => '/assets/hero_8dir/hero_' + name + s + '.png'),
  )
  sprites.push(...(await Promise.all(files.map(loadImage))))
  ;[cat, catNormal] = await Promise.all(
    ['', 'Normal'].map((s) => loadImage('/assets/yinwu/catMultiview' + s + '.png')),
  )
}
export async function statue(stage: number) {
  if (!statues[stage]) {
    const img = await loadImage(getTempleStageConfig(stage).buddhaUrl)
    const ctx = surface(img.width, img.height)
    ctx.drawImage(img, 0, 0)
    const pixels = ctx.getImageData(0, 0, img.width, img.height)
    removeBuddhaBlackBackground(pixels.data, img.width, img.height)
    ctx.putImageData(pixels, 0, 0)
    statues[stage] = ctx.canvas
  }
  return statues[stage]
}
export function mapStatue(ctx: CanvasRenderingContext2D, stage: number) {
  if (!stage) return
  glow(ctx, 316, 56, 51, '#160c0ded')
  ctx.drawImage(statues[stage], 289, 15, 54, 72)
}

// Erase only the part of a sprite behind the painted foreground. The
// architectural silhouettes share their foot lines with the collision ellipses.
const occluders = {
  court: new Path2D(
    'M230 168 Q230 155 238 168 L275 168 Q283 154 283 168 L276 178 Q286 194 267 200 L282 206 L281 216 L256 220 L231 216 L231 205 L241 200 Q228 194 236 178Z',
  ),
  well: new Path2D('M202 178 Q237 161 275 178 L278 207 L301 211 L294 222 L211 225 L182 216 L201 207Z'),
  buddha: new Path2D('M241 199 L270 199 Q281 218 264 221 L260 226 L251 226 L249 220 Q235 214 241 199Z'),
}
function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color)
  g.addColorStop(1, 'transparent')
  ctx.fillStyle = g
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
}
function label(ctx: CanvasRenderingContext2D, [x, y]: Point, text: string) {
  ctx.font = 'bold 7px SimSun, serif'
  ctx.textAlign = 'center'
  ctx.lineWidth = 2.4
  ctx.strokeStyle = '#051218'
  ctx.strokeText(text, x, y)
  ctx.fillStyle = '#fff7cf'
  ctx.fillText(text, x, y)
}

export class Actors {
  ctx: CanvasRenderingContext2D
  pet: Point = [0, 0]
  trail: Point[] = []
  facing: Point = [0, 1]
  step = 0
  constructor(canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!
    this.ctx.scale(canvas.width / 512, canvas.height / 288)
  }
  reset(pos: Point) {
    this.trail = []
    this.pet = [pos[0] + 30, pos[1] + 3]
    this.facing = [0, 1]
  }
  follow(pos: Point, dx: number, dy: number, dt: number) {
    if (dx || dy) {
      this.facing = [dx, dy]
      this.step += dt * 9
      this.trail.push([...pos])
    }
    const dist = (p: Point) => Math.hypot(pos[0] - p[0], pos[1] - p[1])
    while (this.trail.length > 1 && dist(this.trail[1]) > 27) this.trail.shift()
    if (this.trail.length && dist(this.pet) > 24) {
      const target = this.trail[0]
      this.pet[0] += (target[0] - this.pet[0]) * Math.min(1, dt * 12)
      this.pet[1] += (target[1] - this.pet[1]) * Math.min(1, dt * 12)
    }
  }
  draw(s: Save, field: Field, view: View, ghost: boolean, time: number, moving: boolean) {
    const { ctx, pet, facing } = this
    const [x, y] = s.position
    const lit = view === 'lit',
      room = rooms[s.place]
    ctx.clearRect(0, 0, 512, 288)
    if (s.place === 'buddha' && lit) {
      const stage = seals(s)
      const a = computeTempleAtmosphere(stage, time)
      const rect = computeBuddhaDrawRect(640, 383, a.buddhaScaleX, a.buddhaScaleY)
      ctx.drawImage(statues[stage], rect.dx * 0.4, rect.dy * 0.4, rect.dw * 0.4, rect.dh * 0.4)
      if (lit) glow(ctx, 256, 87, 78, stage > 1 ? '#f0201945' : '#ffba4b24')
    }
    if (lit) {
      ctx.globalCompositeOperation = 'lighter'
      for (const [lx, ly] of room.lamps ?? []) {
        const pulse = 1 + 0.08 * Math.sin(time * 4 + lx) + 0.04 * Math.cos(time * 9 + ly)
        glow(ctx, lx, ly, 21 * pulse, ghost ? '#23edc457' : '#ff552441')
        glow(ctx, lx, ly, 5 * pulse, ghost ? '#59fff8a1' : '#ffaa529a')
      }
      if (!room.inside) {
        for (let i = 0; i < 10; i++) {
          ctx.save()
          ctx.translate(((i * 91 + time * 5) % 690) - 85, 185 + Math.sin(i * 41 + time * 0.41) * 24)
          ctx.scale(1, 0.23)
          glow(ctx, 0, 0, 105, ghost ? '#6ffffe26' : '#95c6cd20')
          ctx.restore()
        }
        ctx.beginPath()
        for (let i = 0; i < 240; i++) {
          const px = (i * 37.71 - ((time * 28) % 512) + 512) % 512,
            py = (i * 64.49 + time * (160 + (i % 100))) % 300
          ctx.moveTo(px, py)
          ctx.lineTo(px - 0.6, py + 4 + (i % 5))
        }
        ctx.strokeStyle = '#acdde52c'
        ctx.lineWidth = 0.31
        ctx.stroke()
      }
      ctx.globalCompositeOperation = 'source-over'
    }
    const foreground = room.radius && occluders[s.place as keyof typeof occluders]
    const line = room.radius?.[1] ?? 0
    const dir =
      Math.abs(facing[0]) < 0.01
        ? facing[1] < 0
          ? 1
          : 0
        : Math.abs(facing[1]) < 0.01
          ? 2
          : facing[1] > 0
            ? 3
            : 4
    const hero = sprites[dir * 2 + Number(view === 'normal')]
    const size = (room.inside ? 68 : 62) * Math.max(0.53, 1 + (y - 236) * 0.008)
    const frame = moving ? Math.floor(this.step) % 4 : 0
    const bob = moving ? Math.sin(this.step * Math.PI) * 1.15 : Math.sin(time * 2.4) * 0.57
    function sprite(
      img: HTMLImageElement,
      cell: number,
      px: number,
      py: number,
      h: number,
      flip: boolean,
      lift: number,
    ) {
      ctx.save()
      ctx.translate(px, py)
      ctx.scale(flip ? -1 : 1, 1)
      ctx.fillStyle = '#010408aa'
      ctx.beginPath()
      ctx.ellipse(0, 0, h * 0.27, h * 0.058, 0, 0, Math.PI * 2)
      ctx.fill()
      const sx = (cell % (img.width / 192)) * 192,
        sy = Math.floor(cell / (img.width / 192)) * 192
      if (lit && !room.inside) {
        ctx.save()
        ctx.scale(1, -0.48)
        ctx.globalAlpha = 0.17
        ctx.drawImage(img, sx, sy, 192, 192, -h * 0.5, -h * 0.96, h, h)
        ctx.restore()
      }
      ctx.imageSmoothingEnabled = false
      ctx.drawImage(img, sx, sy, 192, 192, -h * 0.5, -h * 0.97 + lift, h, h - lift)
      ctx.restore()
    }
    const drawCat = () =>
      sprite(
        view === 'normal' ? catNormal : cat,
        moving ? frame : 8,
        pet[0],
        pet[1],
        size * 0.44,
        pet[0] > x,
        moving ? bob * 0.8 : Math.sin(time * 3) * 0.35,
      )
    const behindCat = foreground && pet[1] < line
    const behindHero = foreground && y < line
    if (behindCat) drawCat()
    if (behindHero) sprite(hero, frame, x, y, size, facing[0] < 0, bob)
    if (foreground && (behindCat || behindHero)) {
      ctx.save()
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fillStyle = 'black'
      ctx.fill(foreground)
      ctx.restore()
    }
    if (!behindCat && pet[1] < y) drawCat()
    if (ghost) {
      ctx.save()
      ctx.globalAlpha = 0.25
      ctx.globalCompositeOperation = 'lighter'
      sprite(sprites[0], 0, 512 - x, y - 11, size, false, bob)
      ctx.restore()
    }
    if (!behindHero) sprite(hero, frame, x, y, size, facing[0] < 0, bob)
    if (!behindCat && pet[1] >= y) drawCat()
    if (lit) {
      ctx.globalCompositeOperation = 'lighter'
      const lx = x + (dir === 0 ? -1 : facing[0] < 0 ? -1 : 1) * size * 0.205
      glow(ctx, lx, y - size * 0.25, 27, ghost ? '#3cffca88' : '#ff83227a')
      glow(ctx, lx, y - size * 0.25, 8, ghost ? '#92fff8a0' : '#ffb44285')
      for (let i = 1; i <= 50; i++) {
        const fx = (i * 82.2 + Math.sin(time * 0.6 + i) * 11) % 512
        const fy = 275 - ((time * 4 + i * 41.38) % 178)
        ctx.fillStyle = ghost ? '#a3ffe7' : '#f8c789'
        ctx.globalAlpha = 0.42 + 0.4 * Math.cos(i + time * 1.6)
        ctx.fillRect(fx, fy, 0.72, 0.72)
      }
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
    }
    if (view === 'depth' && s.place === 'home')
      measures.forEach((p) => label(ctx, p, field.read(p).z.toFixed(2) + ' m'))
    if (view === 'normal' && s.place === 'hallway')
      faces.forEach((p) => label(ctx, p, 'X ' + field.read(p).n[0].toFixed(2)))
    if (ghost && s.place === 'well')
      ['Ⅱ', 'Ⅲ', 'Ⅰ'].forEach((mark, i) => label(ctx, [208 + i * 31, 192], mark))
  }
}
