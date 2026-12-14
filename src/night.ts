import { Actors, cast, statue, mapStatue } from './actors'
import { icon } from './icons'
import { getTempleStageConfig } from './templeStageLogic'
import { Lighting, clamp, geometry, loadImage } from './space'
import { NightSound } from './sound'
import {
  course,
  marker,
  pins,
  region,
  rooms,
  route,
  tabs,
  walkable,
  type Place,
  type Point,
  type Spot,
  type View,
} from './town'
import {
  fresh,
  inspect,
  items,
  objective,
  persist,
  restore,
  seals,
  unlocked,
  type Item,
  type Page,
} from './story'

const el = (id: string) => document.getElementById(id)!
const button = (label: string, action: () => void) => {
  const b = document.createElement('button')
  b.textContent = label
  b.onclick = action
  return b
}
const game = el('game'),
  frame = el('frame'),
  points = el('points'),
  dialog = document.querySelector('dialog')!
const canvas = el('actors') as HTMLCanvasElement
const paint = el('paint') as HTMLCanvasElement
const targetWidth = clamp(Math.round(Math.max(innerWidth, innerHeight) * devicePixelRatio), 896, 1600)
paint.width = targetWidth
paint.height = Math.round((targetWidth * 9) / 16)
const actors = new Actors(canvas)
const lighting = new Lighting(paint)
const sound = new NightSound()
const asset = (name: string) => '/assets/yinwu/' + name + '.webp'
const imageFor = (art: string) =>
  art.startsWith('fp_') ? '/assets/first_person/' + art + '.jpg' : asset(art)
const keys = new Set<string>()
let state = restore(),
  view: View = 'lit',
  ghost = false,
  layer = -1,
  slice = -1,
  selected: Place | undefined
let path: Point[] = [],
  pending: Spot | undefined,
  pointer: Point = [256, 144]
let busy = false,
  request = 0,
  toastTimer = 0,
  lastStep = 0,
  lastSave = 0
let width = 0,
  height = 0,
  left = 0,
  top = 0

const atlas = () => layer >= 0
let reduced = matchMedia('(prefers-reduced-motion:reduce)').matches

function toast(message: string) {
  clearTimeout(toastTimer)
  el('toast').textContent = message
  el('toast').style.opacity = '1'
  toastTimer = window.setTimeout(() => (el('toast').style.opacity = '0'), 2600)
}
function save() {
  if (!persist(state)) toast('本机存档不可用')
}
function stop() {
  keys.clear()
  path = []
  pending = undefined
}
function close() {
  dialog.close()
  save()
  hud()
}
function show(page: Page) {
  stop()
  const art = el('illustration')
  art.hidden = !page.art
  art.classList.toggle('figure', ['lin', 'keeper', 'bride', 'spirit', 'stage'].includes(page.art))
  art.style.backgroundImage = page.art
    ? 'url("' +
      (page.art === 'stage' ? getTempleStageConfig(seals(state)).buddhaUrl : imageFor(page.art)) +
      '")'
    : ''
  el('tag').textContent = page.tag || '阴雾古镇'
  el('heading').textContent = page.title
  el('text').textContent = page.body
  el('choices').replaceChildren(...page.choices.map((c) => button(c.text, c.run)))
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  save()
}
function inventory() {
  show({
    title: '林小盏的行囊',
    tag: '阿柑随行　·　血封 ' + seals(state) + ' / 3',
    art: '',
    body: state.bag.length ? '点选物品，查阅来历。' : '空空的布袋里，只有几根橘色的毛。',
    choices: [],
  })
  for (const id of state.bag) {
    const b = button(items[id][0], () => {
      const actions = [{ text: '返回行囊', run: inventory }]
      if (id === 'fish')
        actions.unshift({
          text: '喂阿柑',
          run: () => {
            state.bag = state.bag.filter((x) => x !== 'fish')
            give('bond')
            show({
              title: '阿柑',
              art: 'fp_cat_bg',
              tag: '猫铃入袋',
              body: '它用脑袋顶开你的手，一枚小铃滚了出来。铃里装着十七年前的雨声。',
              choices: [{ text: '摸摸它', run: close }],
            })
          },
        })
      show({
        title: items[id][0],
        tag: '行囊 · 旧物',
        art: id === 'name' ? 'ledger' : 'items',
        body: items[id][1],
        choices: actions,
      })
    })
    const img = new Image()
    img.src =
      '/assets/ui/icon_' +
      (id === 'ash' ? 'incense' : ['tea', 'fish', 'bond', 'life'].includes(id) ? 'jade' : 'talisman') +
      '.jpg'
    b.className = 'item'
    b.prepend(img)
    el('choices').append(b)
  }
}
function journal() {
  const t = objective(state)
  const steps = route(state.place, t.place, unlocked(state))
  show({
    title: t.title,
    tag: '子时阴雾　·　手记',
    art: 'lin',
    body:
      '我是林小盏。阿柑跟着我，在这座镇子过了无数个子时。破去三道血封，去大雄宝殿问清替魂的代价。\n\n' +
      steps.map((x) => rooms[x].title).join(' → ') +
      '\n' +
      t.tip,
    choices: [
      {
        text: '查看舆图',
        run: () => {
          close()
          map(region(t.place), t.place)
        },
      },
      { text: '继续寻路', run: close },
    ],
  })
}
function settings() {
  show({
    title: '子时水巷 · 阴雾志异',
    tag: '阴雾古镇　·　自动存档',
    art: '',
    body:
      '点地面行走，点地标走近查验。方向键或 WASD 移动，E 互动。\nM 舆图　B 行囊　Q 灵视　L 拆层　1–3 切换视图\n点击左上方手记查看当前线索。深度以场景估算米数显示，法线以镜头为坐标系。' +
      (state.ending ? '\n已达成 · ' + state.ending : ''),
    choices: [
      {
        text: reduced ? '恢复动态' : '减少动态',
        run: () => {
          reduced = !reduced
          settings()
        },
      },
      {
        text: '旧版游戏',
        run: () => {
          location.href = '/classic.html'
        },
      },
      {
        text: '重新入镇',
        run: () =>
          show({
            title: '重回第一个子时？',
            body: '将重置本篇的行囊、血封与探索进度。',
            art: '',
            choices: [
              { text: '保留进度', run: close },
              {
                text: '确认重置',
                run: () => {
                  state = fresh()
                  close()
                  go('street')
                },
              },
            ],
          }),
      },
      { text: '继续', run: close },
    ],
  })
}
function give(item: Item) {
  if (!state.bag.includes(item)) {
    state.bag.push(item)
    sound.note(330)
    save()
    hud()
  }
}
function mode(next: View, spirit = false) {
  shadeTime = -1
  view = next
  ghost = spirit
  slice = -1
  sound.note(ghost ? 123 : 392, 0.7)
  hud()
}
function use(spot: Spot) {
  if (spot.action) {
    inspect(state, spot.action, {
      show,
      close,
      go,
      give,
      mode,
      view,
      ghost,
      field: lighting.field,
      sound: (hz) => sound.note(hz),
    })
  } else if (spot.to) go(spot.to)
}
function go(to: Place) {
  if (!route(state.place, to, unlocked(state)).length) return
  dialog.close()
  const from = state.place
  const entry = rooms[to].spots.find((p) => p.to === from)?.feet
  const start = rooms[to].start
  state.place = to
  state.position = entry && walkable(to, ...entry) ? [...entry] : [...start]
  if (!state.visited.includes(to)) state.visited.push(to)
  layer = -1
  selected = undefined
  view = 'lit'
  ghost = false
  actors.reset(state.position)
  save()
  sound.note(164)
  void load()
}
function map(index: number, focus?: Place) {
  layer = index
  selected = focus
  if (index < 0) selected = undefined
  pointer = [256, 144]
  void load()
}
function toggleMap() {
  map(atlas() ? -1 : 0)
}

const castReady = cast()
async function load() {
  const ticket = ++request
  stop()
  busy = true
  el('veil').textContent = atlas() ? tabs[layer] : rooms[state.place].title
  el('veil').hidden = false
  const stage = seals(state)
  const id = atlas() ? 'map' + layer : state.place === 'buddha' ? 'buddha' + stage : state.place
  const url = atlas()
    ? asset(id)
    : state.place === 'buddha'
      ? getTempleStageConfig(stage).bgUrl
      : asset(id)
  try {
    const [art, field] = await Promise.all([
      loadImage(url),
      geometry(id),
      castReady,
      state.place === 'buddha' || layer === 4 ? statue(stage) : null,
    ])
    if (ticket !== request) return
    lighting.set(art, field)
    shadeTime = -1
    game.classList.toggle('atlas', atlas())
    busy = false
    hud()
    layout()
    el('veil').hidden = true
  } catch (error) {
    if (ticket !== request) return
    console.error(error)
    el('veil').replaceChildren(button('雾太浓了 · 重新载入', () => location.reload()))
  }
}

function locate(p: Point) {
  const b = frame.getBoundingClientRect()
  return [
    clamp(((p[0] - b.left) * 512) / b.width, 0, 512),
    clamp(((p[1] - b.top) * 288) / b.height, 0, 288),
  ] as Point
}
function layout() {
  const w = game.clientWidth,
    h = game.clientHeight
  const portrait = w / h < 0.84
  const scale = atlas()
    ? Math.min(w / (portrait ? 408 : 512), (h - (h < 590 ? 32 : 102)) / 234)
    : portrait
      ? (h - 205) / 288
      : Math.min(Math.max(w / 512, h / 288), w / 367, h / 246)
  width = 512 * scale
  height = 288 * scale
  top = atlas() ? (h - height) / 2 + (portrait ? -30 : 0) : portrait ? 124 : (h - height) * 0.57
  frame.style.width = width + 'px'
  frame.style.height = height + 'px'
  frame.style.top = top + 'px'
  camera()
}
function camera() {
  const w = game.clientWidth
  left =
    width <= w
      ? (w - width) / 2
      : clamp(w / 2 - ((atlas() ? 256 : state.position[0]) * width) / 512, w - width, 0)
  frame.style.left = left + 'px'
  // Pins outside a portrait crop remain actionable on its edge. Stack
  // collisions vertically so the second door never steals the first tap.
  const placed: { x: number; y: number; margin: number }[] = []
  for (const pin of points.querySelectorAll<HTMLElement>('.pin')) {
    const px = (Number(pin.dataset.x) * width) / 512
    const margin = pin.offsetWidth / 2 + 8
    const x = clamp(px, Math.max(margin, -left + margin), Math.min(width - margin, w - left - margin))
    let y = (Number(pin.dataset.y) * height) / 288
    while (placed.some((p) => Math.abs(p.x - x) < margin + p.margin && Math.abs(p.y - y) < 42)) y -= 43
    placed.push({ x, y, margin })
    pin.style.top = y + 'px'
    pin.style.left = x + 'px'
    pin.classList.toggle('off', Math.abs(x - px) > 36)
    pin.classList.toggle('west', x > px)
  }
}
function pin(p: Point, label: string, action: () => void, style: string) {
  const b = button('', action)
  const title = document.createElement('b')
  title.textContent = label
  b.append(title)
  b.dataset.x = String(p[0])
  b.className = 'pin ' + style
  b.dataset.y = String(p[1])
  points.append(b)
}
function mapSelection() {
  const info = el('mapInfo')
  info.replaceChildren()
  if (!selected) {
    info.textContent = ghost
      ? seals(state) === 3
        ? '血线归于佛前'
        : '血线指向尚存的血封'
      : '点选地标查看路线'
    return
  }
  const dest = selected
  const track = route(state.place, dest, unlocked(state))
  if (!track.length) return
  const name = rooms[dest].title
  info.append(
    track.length > 1 && innerWidth > 840
      ? track.map((id) => rooms[id].title.split('（')[0]).join(' › ')
      : name,
  )
  if (layer === 0) info.append(button('展开分图', () => map(region(dest), dest)))
  info.append(
    button(dest === state.place ? '回到此地' : '前往 →', () =>
      dest === state.place ? map(-1) : go(dest),
    ),
  )
}
function hud() {
  const t = objective(state)
  const title = atlas() ? '阴雾古镇' : rooms[state.place].title
  document.querySelector('h1')!.textContent = title.split('（')[0]
  el('chapter').textContent = t.title
  el('goal').textContent = t.next ? '前往' + rooms[t.next].title : t.tip
  el('count').textContent = seals(state) + ' / 3'
  document.querySelectorAll('.seals i').forEach((p, i) => p.classList.toggle('broken', i < seals(state)))
  document
    .querySelectorAll<HTMLElement>('[data-view]')
    .forEach((b) => b.classList.toggle('active', b.dataset.view === view))
  el('spirit').classList.toggle('active', ghost)
  el('slices').hidden = view !== 'layers'
  el('readout').hidden = view !== 'depth' && view !== 'normal'
  el('mapTabs').hidden = el('mapInfo').hidden = !atlas()
  el('map').innerHTML = icon('map') + (atlas() ? '收图' : '舆图') + '<kbd>M</kbd>'
  el('slices').replaceChildren(
    ...['全层', '近景', '中景', '远景'].map((name, i) => {
      const b = button(name, () => {
        slice = i - 1
        hud()
      })
      b.classList.toggle('active', slice === i - 1)
      return b
    }),
  )
  points.replaceChildren()
  if (atlas()) {
    el('mapTabs').replaceChildren(
      ...tabs.map((name, i) => {
        const b = button(name, () => map(i))
        if (layer === i) b.className = 'active'
        return b
      }),
    )
    const here = marker(state.place, layer)
    for (const [key, p] of Object.entries(pins[layer])) {
      const dest = key as Place
      if (dest === 'house' && !unlocked(state)) continue
      const current = here === dest
      const name =
        layer === 0 && dest === 'yard'
          ? '学校'
          : layer === 0 && dest === 'bridge'
            ? '古寺'
            : rooms[dest].title.split('（')[0]
      pin(
        p,
        (current && game.clientWidth > 620 ? '所在 · ' : '') + name,
        () => {
          selected = dest
          pointer = p
          hud()
        },
        (current ? 'here ' : dest === marker(t.place, layer) ? 'quest ' : '') +
          (selected === dest ? 'selected' : ''),
      )
    }
    if (layer === 3 && !unlocked(state))
      pin([365, 214], '封锁铁门', () => toast('从走廊内侧开锁 · 寻找纸娘的钥匙和背面拓印'), 'door')
    mapSelection()
  } else {
    for (const p of rooms[state.place].spots) {
      const target = t.next ? p.to === t.next : p.action === t.action
      pin(
        p.at,
        p.action === 'gate' && unlocked(state) ? '替魂旧宅' : p.label,
        () => {
          stop()
          path = course(state.place, state.position, p.feet)
          pending = p
        },
        target ? 'quest' : p.to ? 'door' : '',
      )
    }
  }
  camera()
}

function slide(dx: number, dy: number) {
  const pos = state.position
  if (walkable(state.place, pos[0] + dx, pos[1])) pos[0] += dx
  if (walkable(state.place, pos[0], pos[1] + dy)) pos[1] += dy
}
function update(dt: number, time: number) {
  const pos = state.position
  const [x, y] = pos
  const speed = dt * 91
  if (keys.size) {
    const down = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
    const dx = down('d', 'arrowright') - down('a', 'arrowleft')
    const dy = down('s', 'arrowdown') - down('w', 'arrowup')
    const f = speed / Math.max(1, Math.hypot(dx, dy))
    slide(dx * f, dy * f * 0.76)
  } else if (path.length) {
    let budget = speed
    while (path.length && budget > 0) {
      const [tx, ty] = path[0]
      const d = Math.hypot(tx - pos[0], ty - pos[1])
      if (d <= budget) {
        pos[0] = tx
        pos[1] = ty
        budget -= d
        path.shift()
      } else {
        pos[0] += ((tx - pos[0]) * budget) / d
        pos[1] += ((ty - pos[1]) * budget) / d
        break
      }
    }
  } else if (pending) {
    const spot = pending
    pending = undefined
    if (Math.hypot(x - spot.feet[0], y - spot.feet[1]) < 14) use(spot)
    else toast('这里过不去')
    return false
  }
  const moving = pos[0] !== x || pos[1] !== y
  actors.follow(pos, pos[0] - x, pos[1] - y, dt)
  if (moving) {
    if (time - lastStep > 0.34) {
      sound.note(90, 0.12)
      lastStep = time
    }
    if (time - lastSave > 1) {
      save()
      lastSave = time
    }
    if (width > game.clientWidth) camera()
  }
  return moving
}

function atlasOverlay() {
  const ctx = actors.ctx
  ctx.clearRect(0, 0, 512, 288)
  const gradient = ctx.createLinearGradient(0, 0, 0, 288)
  for (const [pos, color] of [
    [0, '#050a0e'],
    [0.105, '#050a0efc'],
    [0.19, '#050a0e00'],
    [0.84, '#050a0e00'],
    [0.92, '#050a0e'],
    [1, '#050a0e'],
  ] as const)
    gradient.addColorStop(pos, color)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 512, 288)
  function fog(x: number, y: number, rx: number, ry: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(rx, ry)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, '#13222aff')
    g.addColorStop(0.46, '#13222aff')
    g.addColorStop(1, '#19272f00')
    ctx.fillStyle = g
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 32; i++) {
      const dx = Math.cos(i * 2.52) * rx * 0.7,
        dy = Math.sin(i * 3.63) * ry * 0.52
      const r = rx * (0.28 + 0.1 * Math.sin(i))
      const cloud = ctx.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r)
      cloud.addColorStop(0, '#76989e22')
      cloud.addColorStop(1, 'transparent')
      ctx.fillStyle = cloud
      ctx.fillRect(x + dx - r, y + dy - r, r * 2, r * 2)
    }
    ctx.restore()
  }
  if (layer === 4 && view === 'lit') mapStatue(ctx, seals(state))
  if (!unlocked(state)) {
    if (layer === 3) fog(458, 101, 168, 214)
    if (layer === 0) fog(193, 29, 74, 68)
  }
  if (ghost) {
    // The three threads lead to the seal sites. The school wall catches
    // the thread until the player has opened the gate from the corridor.
    const source = pins[layer][marker(state.place, layer) ?? state.place] ?? [256, 250]
    const targets: Place[] = []
    if (!state.bag.includes('key')) targets.push('shop')
    if (!state.bag.includes('name')) targets.push(unlocked(state) ? 'house' : 'yard')
    if (!state.bag.includes('life')) targets.push('well')
    if (!targets.length) targets.push('buddha')
    ctx.save()
    ctx.strokeStyle = '#ff674c'
    ctx.lineWidth = 1.1
    ctx.shadowColor = '#df3323'
    ctx.shadowBlur = 9
    for (const target of targets) {
      const end = pins[layer][marker(target, layer) ?? target]
      if (!end) continue
      ctx.beginPath()
      ctx.moveTo(...source)
      ctx.bezierCurveTo(source[0] - 35, source[1] - 51, end[0] + 51, end[1] + 47, ...end)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(...end, 9, 0, 2 * Math.PI)
      ctx.stroke()
    }
    ctx.restore()
  }
  if (selected) {
    const dest = pins[layer][selected]
    const source = pins[layer][marker(state.place, layer) ?? state.place]
    if (dest && source) {
      ctx.beginPath()
      ctx.moveTo(...source)
      const steps = route(state.place, selected, unlocked(state))
      for (const place of steps) {
        const p = pins[layer][place]
        if (p) ctx.lineTo(...p)
      }
      ctx.strokeStyle = '#ffde91'
      ctx.lineWidth = 1
      ctx.setLineDash([3, 3])
      ctx.stroke()
      ctx.setLineDash([])
    }
  }
}

let previous = 0,
  shadeTime = -1
function tick(ms: number) {
  requestAnimationFrame(tick)
  if (busy || dialog.open || !lighting.field || document.hidden) return
  const time = ms / 1000,
    dt = Math.min(0.1, time - previous)
  if (dt < 0.015) return
  previous = time
  const moving = !atlas() && update(dt, time)
  if (busy) return
  const now = reduced ? 0 : time
  if (time - shadeTime > 0.095 || moving || shadeTime < 0) {
    lighting.draw(view, ghost, atlas(), atlas() ? pointer : state.position, now, slice)
    shadeTime = time
  }
  if (atlas()) atlasOverlay()
  else actors.draw(state, lighting.field, view, ghost, now, moving)
  if (!el('readout').hidden) {
    const hit = lighting.field.read(pointer)
    el('readout').textContent =
      view === 'depth'
        ? '进深　' + hit.z.toFixed(2) + ' m'
        : 'XYZ　' + hit.n.map((n) => n.toFixed(2)).join('  ')
  }
}
function interact() {
  const [x, y] = state.position
  const distance = (p: Spot) => Math.hypot(x - p.feet[0], y - p.feet[1])
  const nearest = [...rooms[state.place].spots].sort((a, b) => distance(a) - distance(b))[0]
  if (distance(nearest) < 42) {
    stop()
    use(nearest)
  } else toast('靠近地标，或点选名称自动行走')
}
for (const b of document.querySelectorAll<HTMLElement>('[data-icon]'))
  b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon!))
for (const b of document.querySelectorAll<HTMLElement>('[data-view]'))
  b.onclick = () => mode(b.dataset.view as View)
el('map').onclick = toggleMap
el('player').onclick = el('bag').onclick = inventory
el('settings').onclick = settings
el('mission').onclick = journal
el('spirit').onclick = () => mode('lit', !ghost)
el('audio').onclick = () => {
  sound.toggle()
  el('audio').innerHTML = icon(sound.on ? 'sound' : 'mute')
  toast(sound.on ? '雨声已开' : '声音已关')
}
dialog.querySelector('button')!.onclick = close
dialog.oncancel = (e) => {
  e.preventDefault()
  close()
}
frame.addEventListener('pointermove', (e) => {
  pointer = locate([e.clientX, e.clientY])
})
canvas.onpointerdown = (e) => {
  if (busy) return
  pointer = locate([e.clientX, e.clientY])
  if (atlas()) {
    const nearby = Object.entries(pins[layer]).find(
      ([key, [x, y]]) =>
        (key !== 'house' || unlocked(state)) && Math.hypot(x - pointer[0], y - pointer[1]) < 40,
    )
    selected = nearby?.[0] as Place | undefined
    hud()
  } else {
    stop()
    path = course(state.place, state.position, pointer)
  }
}
window.addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || busy || dialog.open) return
  const k = e.key.toLowerCase()
  if (['a', 'w', 's', 'd', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) {
    if (!atlas()) {
      keys.add(k)
      path = []
      pending = undefined
    }
    e.preventDefault()
    return
  }
  if (e.repeat) return
  if (k === 'm' || (k === 'escape' && atlas())) toggleMap()
  if (k === 'b') inventory()
  if (k === 'q') mode('lit', !ghost)
  if (k === 'e' && !atlas()) interact()
  if (k === 'l') mode(view === 'layers' ? 'lit' : 'layers')
  if (['1', '2', '3'].includes(k)) mode((['lit', 'depth', 'normal'] as View[])[+k - 1])
})
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
window.addEventListener('blur', () => {
  keys.clear()
  save()
})
window.addEventListener('pagehide', save)
window.addEventListener('resize', layout)
actors.reset(state.position)
void load()
requestAnimationFrame(tick)
