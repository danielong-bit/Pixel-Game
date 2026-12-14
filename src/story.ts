import type { Encounter, Place, Point, View } from './town'
import { rooms, route, walkable } from './town'
import type { Field } from './space'

export const items = {
  tea: ['还阳汤', '战斗时回复两格心火。喝完可回百草堂再取。'],
  fish: ['一尾酥鱼', '阿柑认得这味道。到行囊里喂它。'],
  bond: ['猫铃', '每场斗法，阿柑会替你挡下第一次失手。铃内刻着一个「盏」字。'],
  rubbing: ['空白拓片', '三道压痕被墨水涂平。用深度读出林家牌位上的纸人身量。'],
  measure: ['裁纸尺', '由近到远裁三刀，剪下来的纸正好有我这么高。'],
  key: ['锈花钥匙', '钥匙齿像一排小孩的乳牙。还需要校钟和镜中的开门顺序。'],
  roll: ['半本点名册', '最后一排只有我的名字。去走廊查看反写的值日表。'],
  mirror: ['背面拓印', '铁门的机关朝向墙内。按镜中的顺序叩响门环。'],
  name: ['替魂簿残页', '林小盏，落水。以纸为骨，借猫一命。落款竟是我自己的字。'],
  ash: ['返魂香', '香灰在手心写着「唤它三声」。在古井前开启阴界灵视。'],
  thread: ['红线', '荒祠供着一只空猫窝。红线另一端系在井下。'],
  life: ['第九命', '我一直以为阿柑跟着我。原来，是它牵着我走。'],
} as const
export type Item = keyof typeof items
export interface Save {
  place: Place
  position: Point
  bag: Item[]
  visited: Place[]
  ending: string
}
export const fresh = (): Save => ({
  place: 'street',
  position: [...rooms.street.start],
  bag: [],
  visited: ['street'],
  ending: '',
})
const storage = 'yinwu.lantern.1'
export function restore(): Save {
  try {
    const s: Save = JSON.parse(localStorage.getItem(storage) || 'null')
    if (
      s &&
      Object.hasOwn(rooms, s.place) &&
      Array.isArray(s.bag) &&
      Array.isArray(s.visited) &&
      s.bag.every((item) => Object.hasOwn(items, item)) &&
      walkable(s.place, ...s.position)
    )
      return s
  } catch {}
  return fresh()
}
export function persist(s: Save) {
  try {
    localStorage.setItem(storage, JSON.stringify(s))
    return true
  } catch {
    return false
  }
}
export const seals = (s: Save) =>
  Number(s.bag.includes('key')) + Number(s.bag.includes('name')) + Number(s.bag.includes('life'))
export const unlocked = (s: Save) => s.visited.includes('house')

interface Task {
  title: string
  place: Place
  action: Encounter
  tip: string
}
export function task(s: Save): Task {
  const has = (id: Item) => s.bag.includes(id)
  if (!has('rubbing'))
    return { title: '纸上归人', place: 'alley', action: 'print', tip: '查验墙上倒行的脚印' }
  if (!has('measure'))
    return { title: '量身做纸', place: 'home', action: 'portrait', tip: '切换 Metric 深度，查验牌位' }
  if (!has('key'))
    return { title: '借一张脸', place: 'shop', action: 'paper', tip: '找无面纸娘，解开第一道血封' }
  if (!has('roll')) return { title: '末班点名', place: 'yard', action: 'bell', tip: '听听没有响的校钟' }
  if (!has('mirror'))
    return { title: '镜中来信', place: 'hallway', action: 'mirror', tip: '切换 Surface 法线，查值日表' }
  if (!unlocked(s))
    return { title: '第四扇门', place: 'hallway', action: 'gate', tip: '按反写的次序叩响铁门' }
  if (!has('name'))
    return { title: '谁替了谁', place: 'house', action: 'ledger', tip: '翻开替魂簿，取回名字' }
  if (!has('ash'))
    return { title: '一炷返魂', place: 'court', action: 'incense', tip: '向青铜香炉借一炷香' }
  if (!has('thread'))
    return { title: '断线之人', place: 'well', action: 'shrine', tip: '到荒祠里找红线' }
  if (!has('life'))
    return { title: '井中唤魂', place: 'well', action: 'wellSeal', tip: '开启阴界灵视，查验古井' }
  return {
    title: s.ending ? '余生回响' : '佛前还愿',
    place: 'buddha',
    action: 'altar',
    tip: s.ending ? '再次问佛，选择另一个结局' : '抬头，看看佛是谁',
  }
}
export function objective(s: Save) {
  const t = task(s)
  const next = route(s.place, t.place, unlocked(s))[1]
  return { ...t, next }
}

export interface Choice {
  text: string
  run: () => void
}
export interface Page {
  title: string
  body: string
  art: string
  choices: Choice[]
  tag?: string
}
interface UI {
  show: (page: Page) => void
  close: () => void
  give: (item: Item) => void
  go: (place: Place) => void
  sound: (hz: number) => void
  mode: (view: View, ghost: boolean) => void
  view: View
  ghost: boolean
  field: Field
}
export function inspect(s: Save, id: Encounter, ui: UI) {
  const { show, close, give, go, field, sound } = ui
  const has = (item: Item) => s.bag.includes(item)
  function page(
    title: string,
    body: string,
    art: string,
    choices: Choice[] = [{ text: '收起', run: close }],
    tag = '近观',
  ) {
    show({ title, body, art, choices, tag })
  }
  function found(item: Item, body: string, art: string) {
    give(item)
    page(items[item][0], body, art, undefined, '已入行囊')
  }
  function sight(view: View, ghost = false) {
    return [
      {
        text: ghost ? '开启阴界灵视' : view === 'depth' ? '转入 Metric 深度' : '转入 Surface 法线',
        run: () => {
          close()
          ui.mode(view, ghost)
        },
      },
    ]
  }
  function sequence(
    title: string,
    art: string,
    hint: string,
    labels: string[],
    answer: number[],
    done: () => void,
  ) {
    let step = 0
    function round(missed = false) {
      page(
        title,
        hint +
          '\n' +
          (missed ? '错了。墙里传来一声笑，重头再来。' : '已应 ' + step + ' / ' + answer.length),
        art,
        labels.map((text, i) => ({
          text,
          run: () => {
            sound(210 + i * 105)
            if (answer[step] !== i) {
              step = 0
              round(true)
              return
            }
            if (++step === answer.length) done()
            else round()
          },
        })),
        '解谜',
      )
    }
    round()
  }
  function broken(item: 'key' | 'name' | 'life', body: string) {
    give(item)
    const stage = seals(s)
    sound(98)
    page(
      ['', '金漆剥落', '齿间红线', '万口同声'][stage],
      body,
      'stage',
      [{ text: '收下' + items[item][0], run: close }],
      '大雄宝殿　·　血封 ' + stage + ' / 3',
    )
  }
  function fight(name: string, art: string, turns: number[], win: () => void) {
    let hp = 3,
      turn = 0,
      shield = has('bond')
    const signs = [
      '它举起纸灯，火舌卷向窗纸。',
      '它俯身汲水，井口升起白雾。',
      '它缩进一具纸壳，脸上只剩一道折痕。',
    ]
    const moves = ['泼水', '掷纸', '燃灯']
    function combat(log: string) {
      const choices: Choice[] = moves.map((text, i) => ({
        text,
        run: () => {
          if (i === turns[turn]) {
            sound(440 + turn * 65)
            if (++turn === turns.length) {
              win()
              return
            }
            combat('破去一重怨气。')
          } else if (shield) {
            shield = false
            combat('阿柑咬住你的衣角，挡下一击。')
          } else if (--hp <= 0)
            page('灯灭了', '你从刚才那句话里醒来。纸娘已替你答过一次。', art, [
              { text: '重燃心火', run: () => fight(name, art, turns, win) },
              { text: '先离开', run: close },
            ])
          else {
            sound(73)
            combat('心火被吸走一缕。')
          }
        },
      }))
      if (has('tea') && hp < 3)
        choices.push({
          text: '还阳汤',
          run: () => {
            s.bag = s.bag.filter((v) => v !== 'tea')
            hp = Math.min(3, hp + 2)
            combat('心火复燃。')
          },
        })
      page(
        name,
        log + '\n' + signs[turns[turn]] + '\n水灭火，纸吸水，火焚纸。',
        art,
        choices,
        '斗法　心火 ' + hp + '/3　怨气 ' + (turns.length - turn),
      )
    }
    combat('守住自己的灯。')
  }
  switch (id) {
    case 'doctor':
      found(
        'tea',
        '「药引是你娘寄存的。十七年前，她说，若有一天纸人来问路，先给她暖暖身子。」',
        'fp_taoist',
      )
      break
    case 'noodle':
      if (has('bond'))
        page('长寿面摊', '两副碗筷。老板娘把你那碗放到桌下，郑重地把另一碗摆在阿柑面前。', 'fp_noodle')
      else
        found(
          'fish',
          '「面给活人，鱼给领路的。姑娘，你要哪一种？」阿柑替你叼走了鱼。打开行囊喂它。',
          'fp_noodle',
        )
      break
    case 'print':
      if (has('rubbing')) page('雨里的脚印', '来时一串猫爪。回去时，多了一双湿漉漉的小鞋。', 'alley')
      else
        found(
          'rubbing',
          '脚印从井底一路走到墙上。拓下鞋印，纸背浮出母亲的字。「小盏，回老宅。用深度看牌位，先近后远。」',
          'alley',
        )
      break
    case 'portrait': {
      if (!has('rubbing')) {
        page('缺了一块的牌位', '牌位下有半个鞋印。小巷里或许留着另一半。', 'home')
        break
      }
      if (has('measure')) {
        page('林氏祖先', '最末那块小小的牌位上，刻着你的生辰。卒年被猫爪刮掉了。', 'home')
        break
      }
      if (ui.view !== 'depth') {
        page(
          '看不见的刻度',
          '纸墨会骗人，距离却不会。切到深度后，再摸一次牌位。',
          'home',
          sight('depth'),
        )
        break
      }
      const depths = measurements(field)
      const order = [0, 1, 2].sort((a, b) => depths[a] - depths[b])
      sequence(
        '裁衣三寸',
        'home',
        '依照实测进深，由近至远按下三处印记。',
        depths.map((d, i) => ['牌位', '桌角', '后门'][i] + ' ' + d.toFixed(2) + ' m'),
        order,
        () => found('measure', '尺背夹着一根橘色的毛。纸扎铺里忽然有人喊了一声「妹妹」。', 'ledger'),
      )
      break
    }
    case 'paper':
      if (has('key')) page('纸娘', '风从她的眼洞里吹出来。「记得，铁门只听反话。」', 'bride')
      else if (!has('measure'))
        page('无面纸娘', '「我和你只差一寸。拿林家的裁纸尺来，我就把脸还给你。」', 'bride')
      else
        page('无面纸娘', '「娘给我点了眼，却把名字给了你。妹妹，把你的脸也借给我吧。」', 'bride', [
          {
            text: '斩断提线',
            run: () =>
              fight('无面纸娘', 'bride', [0, 2, 1], () =>
                broken(
                  'key',
                  '第一道血封碎了。佛的金漆开始剥落。她把一柄钥匙塞进你手里。「明天还要上学。」',
                ),
              ),
          },
        ])
      break
    case 'bell':
      found(
        'roll',
        '旗绳拍着锈杆，敲了十三下。点名册最后一行写着「林小盏，缺席十七年」。走廊的值日表映出一张背脸。',
        'yard',
      )
      break
    case 'mirror': {
      if (!has('roll')) {
        page('值日表', '名字都被擦掉了。去操场听一次点名。', 'hallway')
        break
      }
      if (ui.view !== 'normal') {
        page('值日表', '纸是反贴的。换到法线，照出三个门面的朝向。', 'hallway', sight('normal'))
        break
      }
      found(
        'mirror',
        '镜中的纸背压着三个门环。把法线的 X 分量从小排到大，就是叩门的次序。\n' + inscription(field),
        'lock',
      )
      break
    }
    case 'gate':
      if (unlocked(s)) go('house')
      else if (!has('key') || !has('mirror'))
        page(
          '封锁铁门',
          !has('key')
            ? '锁眼里塞着纸钱。纸扎铺的纸娘保管着钥匙。'
            : '钥匙只转了一半。查验操场与走廊，找到叩门的顺序。',
          'lock',
        )
      else
        sequence(
          '叩响铁门',
          'lock',
          '按法线 X 从小到大叩门。\n' + inscription(field),
          ['左环', '中环', '右环'],
          knocks(field),
          () => {
            s.visited.push('house')
            go('house')
          },
        )
      break
    case 'ledger':
      if (has('name')) page('替魂旧宅', '旧簿的落款是你。你曾把另一个人的名字写在下一行。', 'ledger')
      else
        page(
          '第十三名',
          '「替魂不是叫死人回来。是教一张纸，记得死人的一生。」守簿人翻过纸页，你看见自己正伏案书写。',
          'ledger',
          [
            {
              text: '划掉自己的名字',
              run: () =>
                fight('守簿人', 'keeper', [1, 2, 0, 1], () =>
                  broken(
                    'name',
                    '第二道血封碎了。佛长出人的牙。簿上有一行朱批。「将猫余寿缝于纸心，每至子时，重写此夜。」',
                  ),
                ),
            },
          ],
        )
      break
    case 'incense':
      found('ash', '香往下烧，灰却往上飘。炉底留着一行爪印，通向后院的荒祠。', 'fp_incense')
      break
    case 'shrine':
      found(
        'thread',
        '一张猫皮大小的供桌，九只长明盏，只有最后一盏还亮着。红线缓缓勒紧了你的手腕。',
        'fp_stele',
      )
      break
    case 'wellSeal':
      if (has('life')) page('古井', '井里没有水。井底铺着一层又一层，画着你笑脸的纸。', 'mouth')
      else if (!has('name') || !has('ash') || !has('thread'))
        page('井边血封', '封上写着「得替魂簿，焚返魂香，牵荒祠线」。井下传来磨爪声。', 'mouth')
      else if (!ui.ghost)
        page(
          '井里的人',
          '倒影里你抱着一只空猫窝。开启阴界灵视，再看井沿的爪痕。',
          'mouth',
          sight('lit', true),
        )
      else
        sequence(
          '九命归一',
          'mouth',
          '循灵视所见，从一爪唤到三爪。井里每应一次，你的影子就薄一分。',
          ['左', '中', '右'],
          [2, 0, 1],
          () =>
            broken(
              'life',
              '第三道血封碎了。佛的肚子动了。阿柑第一次开口说话，声音和你一样。「这回，轮到你放我走了。」',
            ),
        )
      break
    case 'altar': {
      if (seals(s) < 3) {
        page(
          ['金身', '蜕皮', '生齿'][seals(s)] + ' · 大雄宝殿',
          [
            '闭眼的佛数着木鱼。你数了两遍，殿里有三颗心跳。',
            '佛龛里有剥落的金纸，露出的脸长得像纸娘。',
            '它咬住了一根红线。红线的另一头，从后院传来一声猫叫。',
          ][seals(s)],
          'stage',
        )
        break
      }
      function end(title: string, body: string, art: string): Choice {
        return {
          text: title,
          run: () => {
            s.ending = title
            sound(523)
            page(title, body, art, [{ text: '留在镇中', run: close }], '终章 · 阴雾志异')
          },
        }
      }
      const endings = [
        end(
          '放走阿柑',
          '天第一次亮了。橘猫衔着一盏纸灯走过桥。纸灰落在水面上，拼成一句「今天也要吃饱」。',
          'bridge',
        ),
        end(
          '续写子时',
          '你写下自己的名字。灯火一颤。街角的药师又说了一次「你总算来了」。这回，阿柑没有认出你。',
          'street',
        ),
      ]
      if (has('bond'))
        endings.push(
          end(
            '把铃系给佛',
            '铃一响，大佛睁眼替你们做起了梦。第一班渡船开过来。船夫问几位，你说「两位」。',
            'lin',
          ),
        )
      page(
        '第四张脸',
        '佛腹里坐着所有没能走出昨夜的你。它们异口同声地说「不要再用它的命了」。',
        'stage',
        [
          {
            text: '迎战替魂母',
            run: () =>
              fight('替魂母', 'spirit', [2, 1, 0, 2, 0], () =>
                page('最后一笔', '阿柑把笔推到你脚边。谁来替这座镇子做梦？', 'ledger', endings, '还愿'),
              ),
          },
        ],
      )
    }
  }
}

export const measures: Point[] = [
  [254, 125],
  [186, 204],
  [357, 168],
]
export const faces: Point[] = [
  [110, 156],
  [330, 156],
  [470, 156],
]
const inscription = (field: Field) =>
  faces.map((p, i) => ['左', '中', '右'][i] + ' ' + field.read(p).n[0].toFixed(2)).join('　')
export const measurements = (field: Field) => measures.map((p) => Number(field.read(p).z.toFixed(2)))
export const knocks = (field: Field) =>
  [0, 1, 2].sort((a, b) => field.read(faces[a]).n[0] - field.read(faces[b]).n[0])
