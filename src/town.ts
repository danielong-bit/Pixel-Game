export type Place =
  | 'street'
  | 'alley'
  | 'door'
  | 'home'
  | 'shop'
  | 'yard'
  | 'hallway'
  | 'house'
  | 'bridge'
  | 'court'
  | 'well'
  | 'buddha'
export type Point = [number, number]
export type View = 'lit' | 'depth' | 'normal' | 'layers'
export type Encounter =
  | 'doctor'
  | 'noodle'
  | 'print'
  | 'portrait'
  | 'paper'
  | 'bell'
  | 'mirror'
  | 'gate'
  | 'ledger'
  | 'incense'
  | 'shrine'
  | 'wellSeal'
  | 'altar'
export interface Spot {
  label: string
  at: Point
  to?: Place
  action?: Encounter
  // Approach point can differ from what the player inspects, e.g. a high window.
  feet: Point
}
interface Room {
  title: string
  floor: Point[]
  start: Point
  spots: Spot[]
  inside?: boolean
  radius?: [number, number, number, number]
  lamps?: Point[]
}
const exit = (to: Place, label: string, x: number, y: number, feet: Point = [x, y]): Spot => ({
  to,
  label,
  at: [x, y],
  feet,
})
const look = (action: Encounter, label: string, x: number, y: number, feet: Point): Spot => ({
  action,
  label,
  at: [x, y],
  feet,
})

// All geometry is in 512 × 288 painting coordinates. The map reads the same
// directed doors as the actor. The only keyhole is on the corridor side.
export const rooms: Record<Place, Room> = {
  street: {
    title: '主要大街',
    start: [250, 237],
    floor: [
      [38, 252],
      [140, 219],
      [272, 194],
      [337, 194],
      [409, 227],
      [476, 270],
      [38, 270],
    ],
    lamps: [
      [160, 154],
      [201, 159],
      [283, 129],
      [338, 128],
      [367, 151],
      [394, 148],
    ],
    spots: [
      exit('alley', '阴暗小巷', 68, 213, [76, 249]),
      look('doctor', '百草堂药铺', 156, 185, [165, 224]),
      exit('yard', '学校操场', 308, 159, [307, 199]),
      look('noodle', '长寿面摊', 397, 184, [390, 230]),
      exit('bridge', '古寺外', 458, 226, [449, 263]),
    ],
  },
  alley: {
    title: '阴暗小巷',
    start: [196, 249],
    floor: [
      [49, 267],
      [203, 219],
      [314, 193],
      [349, 192],
      [346, 219],
      [455, 264],
      [451, 269],
      [56, 271],
    ],
    lamps: [
      [182, 81],
      [183, 165],
    ],
    spots: [
      exit('street', '主要大街', 74, 238, [92, 260]),
      look('print', '墙上的脚印', 420, 165, [364, 235]),
      exit('door', '家门口', 321, 162, [321, 201]),
    ],
  },
  door: {
    title: '家门口',
    start: [231, 238],
    floor: [
      [31, 250],
      [96, 206],
      [148, 206],
      [192, 224],
      [300, 209],
      [358, 209],
      [460, 236],
      [477, 261],
      [40, 261],
    ],
    lamps: [
      [83, 135],
      [217, 118],
      [278, 134],
      [362, 134],
      [435, 118],
    ],
    spots: [
      exit('home', '林家老宅', 115, 166, [117, 214]),
      exit('shop', '纸扎铺', 327, 162, [325, 216]),
      exit('alley', '阴暗小巷', 444, 227, [439, 249]),
    ],
  },
  home: {
    title: '林家老宅',
    inside: true,
    start: [164, 261],
    floor: [
      [49, 263],
      [122, 232],
      [249, 262],
      [296, 248],
      [326, 192],
      [390, 192],
      [410, 235],
      [452, 263],
      [434, 274],
      [66, 274],
    ],
    lamps: [
      [102, 149],
      [241, 143],
      [381, 153],
    ],
    spots: [
      exit('door', '家门口', 72, 228, [92, 259]),
      look('portrait', '祖先牌位', 255, 119, [344, 211]),
    ],
  },
  shop: {
    title: '纸扎铺',
    inside: true,
    start: [169, 251],
    floor: [
      [56, 262],
      [169, 218],
      [279, 216],
      [361, 232],
      [421, 262],
      [404, 274],
      [67, 274],
    ],
    lamps: [
      [107, 37],
      [191, 46],
      [247, 151],
    ],
    spots: [
      exit('door', '家门口', 91, 224, [103, 253]),
      look('paper', '无面纸娘', 276, 128, [265, 224]),
    ],
  },
  yard: {
    title: '学校操场',
    start: [176, 242],
    floor: [
      [43, 239],
      [105, 202],
      [225, 200],
      [302, 177],
      [384, 177],
      [384, 196],
      [456, 223],
      [424, 267],
      [61, 267],
    ],
    spots: [
      exit('street', '主要大街', 107, 159, [112, 210]),
      look('bell', '无声的校钟', 212, 112, [229, 210]),
      exit('hallway', '教学楼走廊', 377, 132, [365, 186]),
    ],
    lamps: [[377, 136]],
  },
  hallway: {
    title: '教学楼走廊',
    inside: true,
    start: [181, 246],
    floor: [
      [61, 267],
      [134, 225],
      [274, 205],
      [435, 177],
      [487, 174],
      [489, 254],
      [403, 267],
    ],
    lamps: [
      [334, 69],
      [426, 118],
    ],
    spots: [
      exit('yard', '学校操场', 88, 215, [115, 253]),
      look('mirror', '反写的值日表', 312, 145, [327, 210]),
      { ...exit('house', '封锁铁门', 474, 141, [463, 188]), action: 'gate' },
    ],
  },
  house: {
    title: '神秘房子（替魂旧宅）',
    inside: true,
    start: [198, 251],
    floor: [
      [109, 262],
      [155, 218],
      [344, 217],
      [402, 263],
      [363, 274],
      [153, 274],
    ],
    lamps: [
      [202, 154],
      [286, 154],
    ],
    spots: [
      exit('hallway', '教学楼走廊', 137, 220, [156, 251]),
      look('ledger', '替魂簿', 248, 139, [248, 225]),
    ],
  },
  bridge: {
    title: '古寺外',
    start: [95, 243],
    floor: [
      [28, 256],
      [104, 214],
      [186, 187],
      [242, 197],
      [286, 180],
      [311, 182],
      [316, 197],
      [227, 211],
      [175, 229],
      [102, 265],
      [41, 270],
    ],
    lamps: [
      [182, 138],
      [246, 129],
      [330, 116],
      [402, 141],
    ],
    spots: [exit('street', '主要大街', 54, 212, [61, 249]), exit('court', '山门', 294, 147, [292, 189])],
  },
  court: {
    title: '古寺内院',
    start: [173, 247],
    floor: [
      [54, 262],
      [150, 194],
      [222, 180],
      [243, 158],
      [269, 158],
      [300, 178],
      [353, 166],
      [374, 168],
      [384, 198],
      [465, 263],
      [433, 272],
      [93, 272],
    ],
    radius: [256, 211, 32, 12],
    lamps: [
      [123, 157],
      [197, 153],
      [312, 153],
      [395, 155],
    ],
    spots: [
      exit('bridge', '山门', 90, 220, [105, 249]),
      exit('buddha', '大雄宝殿', 253, 116, [255, 170]),
      look('incense', '青铜香炉', 256, 173, [257, 233]),
      exit('well', '古寺后院', 362, 137, [361, 176]),
    ],
  },
  well: {
    title: '古寺后院',
    start: [302, 251],
    floor: [
      [50, 233],
      [102, 191],
      [144, 192],
      [201, 210],
      [296, 204],
      [326, 196],
      [364, 228],
      [415, 252],
      [385, 269],
      [87, 268],
    ],
    radius: [239, 213, 58, 17],
    lamps: [[36, 174]],
    spots: [
      exit('court', '古寺内院', 379, 219, [366, 249]),
      look('shrine', '荒祠', 99, 144, [111, 201]),
      look('wellSeal', '古井 · 血封', 240, 170, [248, 242]),
    ],
  },
  buddha: {
    title: '佛像前 · 大雄宝殿',
    inside: true,
    start: [240, 253],
    floor: [
      [92, 266],
      [166, 194],
      [214, 186],
      [296, 186],
      [348, 194],
      [427, 266],
      [414, 273],
      [97, 273],
    ],
    radius: [256, 218, 27, 12],
    lamps: [
      [165, 123],
      [353, 123],
      [220, 148],
      [295, 148],
    ],
    spots: [
      exit('court', '古寺内院', 128, 226, [152, 254]),
      look('altar', '抬头看佛', 256, 112, [256, 237]),
    ],
  },
}

export function walkable(place: Place, x: number, y: number) {
  const { floor, radius } = rooms[place]
  if (radius && Math.hypot((x - radius[0]) / radius[2], (y - radius[1]) / radius[3]) < 1) return false
  let inside = false
  let [ax, ay] = floor.at(-1)!
  for (const [bx, by] of floor) {
    if (ay > y !== by > y && x < ax + ((y - ay) * (bx - ax)) / (by - ay)) inside = !inside
    ax = bx
    ay = by
  }
  return inside
}

// Flood only connected floor cells. A tap on scenery snaps to the nearest
// reachable foot position, including on opposite sides of the censer.
export function course(place: Place, from: Point, goal: Point): Point[] {
  const queue = [from]
  const parents = [-1]
  const seen = new Set<number>()
  let best = 0,
    distance = Infinity
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]
    const d = Math.hypot(goal[0] - x, goal[1] - y)
    if (d < distance) {
      best = i
      distance = d
    }
    if (d < 2.9) break
    for (const dx of [-4, 0, 4])
      for (const dy of [-4, 0, 4]) {
        const id = Math.round(x + dx) + Math.round(y + dy) * 512
        if (seen.has(id)) continue
        seen.add(id)
        if (!walkable(place, x + dx, y + dy)) continue
        queue.push([x + dx, y + dy])
        parents.push(i)
      }
  }
  const path: Point[] = []
  while (best > 0) {
    path.push(queue[best])
    best = parents[best]
  }
  return path.reverse()
}

export function route(from: Place, to: Place, opened: boolean) {
  const queue: Place[][] = [[from]]
  const visited = new Set<Place>([from])
  for (const path of queue) {
    const current = path.at(-1)!
    if (current === to) return path
    for (const { to: next } of rooms[current].spots) {
      if (!next || visited.has(next) || (next === 'house' && !opened)) continue
      visited.add(next)
      queue.push([...path, next])
    }
  }
  return []
}

export const tabs = ['城镇舆图', '街巷', '林家与纸扎铺', '学校', '古寺']
export const pins: Partial<Record<Place, Point>>[] = [
  {
    yard: [109, 93],
    street: [263, 112],
    alley: [156, 149],
    home: [90, 195],
    shop: [227, 207],
    bridge: [417, 103],
    house: [193, 66],
  },
  { street: [284, 86], alley: [255, 158], door: [131, 218] },
  { door: [230, 213], home: [171, 118], shop: [384, 111] },
  { yard: [109, 138], hallway: [243, 137], house: [429, 107] },
  { bridge: [83, 203], court: [197, 145], buddha: [319, 90], well: [392, 199] },
]
export function region(place: Place) {
  return place === 'door' ? 2 : pins.findIndex((layer, i) => i > 0 && layer[place])
}
export function marker(place: Place, tab: number) {
  if (pins[tab][place]) return place
  if (tab !== 0) return
  return (['street', 'street', 'home', 'yard', 'bridge'] as Place[])[region(place)]
}
