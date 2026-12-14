import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { course, marker, pins, region, rooms, route, walkable, type Place } from './town'
import { Field } from './space'
import { fresh, inspect, measurements, unlocked, type Page } from './story'

const places = Object.keys(rooms) as Place[]

test('every map destination is a reachable room with reciprocal walking routes', () => {
  assert.equal(pins.length, 5)
  assert.equal(places.length, 12)
  for (const place of places) {
    const room = rooms[place]
    assert.equal(marker(place, region(place)), place)
    assert.ok(marker(place, 0))
    assert.ok(walkable(place, ...room.start))
    assert.ok(route('street', place, true).length)
    for (const spot of room.spots) {
      if (spot.to) assert.ok(rooms[spot.to].spots.some((back) => back.to === place))
      const end = course(place, room.start, spot.feet).at(-1) ?? room.start
      assert.ok(Math.hypot(end[0] - spot.feet[0], end[1] - spot.feet[1]) < 6, place + ' ' + spot.label)
    }
  }
})

function field(name: string) {
  const bytes = gunzipSync(readFileSync('public/assets/space/' + name + '.gz'))
  assert.equal(bytes.byteLength, 896 * 504 * 5)
  return new Field(Uint8Array.from(bytes).buffer)
}

test('each painting has centimetre depths and oriented unit surface normals', () => {
  for (const id of [
    ...places.filter((p) => p !== 'buddha'),
    ...pins.map((_, i) => 'map' + i),
    'buddha0',
    'buddha1',
    'buddha2',
    'buddha3',
  ]) {
    const geometry = field(id)
    assert.ok(geometry.far > geometry.near + 4, id)
    const axes = new Set<number>()
    for (let x = 8; x < 500; x += 8) {
      const { n } = geometry.read([x, 170])
      assert.ok(Math.abs(Math.hypot(...n) - 1) < 0.01)
      axes.add(Math.round(n[0] * 10))
    }
    assert.ok(axes.size >= 5, id)
  }
  assert.equal(new Set(measurements(field('home'))).size, 3)
})

test('the iron gate requires both discoveries and a completed knock sequence', () => {
  const s = fresh()
  s.place = 'hallway'
  let page: Page | undefined
  const open = () =>
    inspect(s, 'gate', {
      field: field('hallway'),
      view: 'lit',
      ghost: false,
      show: (p) => {
        page = p
      },
      close() {},
      give() {},
      sound() {},
      mode() {},
      go: (to) => {
        assert.ok(unlocked(s))
        s.place = to
      },
    })
  open()
  assert.deepEqual(route('street', 'house', unlocked(s)), [])
  s.bag.push('key')
  open()
  assert.equal(s.place, 'hallway')
  s.bag.push('mirror')
  open()
  const knocks = ['中', '右', '左']
  for (const knock of knocks) {
    assert.equal(unlocked(s), false)
    page!.choices.find((c) => c.text === knock + '环')!.run()
  }
  assert.equal(s.place, 'house')
  assert.deepEqual(route('yard', 'house', unlocked(s)), ['yard', 'hallway', 'house'])
})
