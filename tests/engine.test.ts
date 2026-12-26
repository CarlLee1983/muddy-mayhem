import { expect, test } from 'vitest'
import { createGame, step } from '../src/game/engine'
import type { Game, Seat } from '../src/game/types'

const seats = Array.from({ length: 6 }, (_, i): Seat => ({
  name: `玩家${i}`,
  level: 'human',
  color: '#000',
  avatar: i,
}))

test.each([
  [2, 4],
  [3, 3],
  [4, 3],
  [5, 2],
  [6, 2],
])('%i 人局每人 %i 隻乾淨小豬，隨機發四張牌', (count, pigs) => {
  const table = seats.slice(0, count)
  const g = createGame(table, 42)
  expect(g).toEqual(createGame(table, 42))
  expect(g.deck).not.toEqual(createGame(table, 43).deck)
  expect(g.players).toHaveLength(count)
  for (const player of g.players) {
    expect(player.hand).toHaveLength(4)
    expect(player.pigs).toEqual(Array(pigs).fill({ mud: 0, gear: null, hp: 0 }))
  }
  expect(g.deck).toHaveLength(100 - count * 4)
  expect(
    new Set([...g.deck, ...g.players.flatMap((p) => p.hand)].map((c) => c.id))
      .size,
  ).toBe(100)
  expect(new Set(g.events).size).toBe(6)
  expect(g.preview).toBeNull()
  expect(g.order).toEqual(table.map((_, i) => (i + g.active) % count))
})

test('只接受二至六人', () => {
  expect(() => createGame(seats.slice(0, 1), 1)).toThrow(RangeError)
  expect(() => createGame([...seats, seats[0]], 1)).toThrow(RangeError)
})

function swap(g: Game) {
  return step(g, {
    type: 'swap',
    ids: g.players[g.active].hand.map((c) => c.id),
  })
}

test('換牌只能選取自己的牌一次，換完才補至四張並交接', () => {
  const g = createGame(seats, 1)
  const p = g.players[g.active]
  p.hand.pop()
  const before = structuredClone(g)
  const id = p.hand[0].id
  for (const ids of [[], [id, id], [g.deck[0].id]]) {
    expect(() => step(g, { type: 'swap', ids })).toThrow(RangeError)
  }
  const next = step(g, { type: 'swap', ids: [id] })
  expect(next.players[g.active].hand).toEqual([
    ...p.hand.slice(1),
    ...g.deck.slice(0, 2),
  ])
  expect(next.discard).toEqual([p.hand[0]])
  expect(next.active).toBe(g.order[1])
  expect(g).toEqual(before)
})

test('出牌先檢查身分和目標，若立即獲勝就不再補牌或接受行動', () => {
  const g = createGame(seats, 7)
  const me = g.players[g.active]
  me.hand[0].kind = 0
  me.pigs[0].mud = 1
  me.pigs[1].mud = 2
  const id = me.hand[0].id
  const targets = [{ p: g.active, i: 0 }]
  expect(() => step(g, { type: 'play', id: -1, targets })).toThrow(RangeError)
  expect(() => step(g, { type: 'play', id, targets: [] })).toThrow(RangeError)
  const next = step(g, { type: 'play', id, targets })
  expect(next.phase).toBe('over')
  expect(next.winners).toEqual([g.active])
  expect(next.players[g.active].hand).toHaveLength(3)
  expect(me.pigs[0].mud).toBe(1)
  expect(() => swap(next)).toThrow(RangeError)
})

function round(g: Game) {
  for (let i = 0; i < g.players.length; i++) g = swap(g)
  return g
}

test('依座位輪流，每三輪結算預告事件，反轉與烈日只維持下一輪，抽完洗回棄牌', () => {
  let g = createGame(seats.slice(0, 3), 2)
  const order = g.order.slice()
  g.events = [5, 2, 3, 1, 0, 4]
  g = round(g)
  expect(g.preview).toBeNull()
  g = round(g)
  expect(g.round).toBe(3)
  expect(g.preview).toBe(5)
  g = round(g)
  expect(g.order).toEqual([...order].reverse())
  expect(g.active).toBe(order[2])
  expect(g.preview).toBeNull()
  g = round(g)
  expect(g.order).toEqual(order)
  g = round(round(g))
  expect(g.sun).toBe(true)
  g = round(g)
  expect(g.sun).toBe(false)
  g = round(g)
  expect(g.deck.length + g.discard.length).toBe(88)
  expect(
    new Set(
      [...g.deck, ...g.discard, ...g.players.flatMap((p) => p.hand)].map(
        (c) => c.id,
      ),
    ).size,
  ).toBe(100)
})

test('十五輪完整對局在最後一個事件之後由泥巴總值最高者共同獲勝', () => {
  let g = createGame(seats, 17)
  g.events = [5, 2, 3, 1, 4, 0]
  for (let i = 0; i < 14; i++) g = round(g)
  for (const p of g.players.slice(1)) p.pigs[0].mud = 2
  expect(g.preview).toBe(4)
  g = round(g)
  expect(g.log.at(-1)).toBe('暴風來襲')
  expect(g.phase).toBe('over')
  expect(g.round).toBe(15)
  expect(g.winners).toEqual([1, 2, 3, 4, 5])
})

test('生氣保護在自己下回合開始時消失，記錄輪末單獨墊底的玩家', () => {
  let g = createGame(seats, 42)
  const [first, second] = g.order
  g.players[first].hits = 2
  g.players[second].hits = 2
  for (const p of g.players) p.pigs[0].mud = 1
  g.players[first].pigs[0].mud = 0
  g = swap(g)
  expect(g.players[second].hits).toBe(0)
  expect(g.players[first].hits).toBe(2)
  for (let i = 1; i < seats.length; i++) g = swap(g)
  expect(g.players[first].hits).toBe(0)
  expect(g.players[first].stats.last).toBe(true)
  expect(g.players[second].stats.last).toBe(false)
})

test('農場嘉年華超過七張要等交接時選牌棄至七張，再由同一人行動', () => {
  const g = createGame(seats, 9)
  const [, second] = g.order
  g.round = 3
  g.preview = 3
  g.events = [3, 1, 2, 4, 0, 5]
  g.players[second].hand.push(...g.deck.splice(0, 3))
  const afterEvent = round(g)
  expect(afterEvent.players[second].hand).toHaveLength(8)
  expect(afterEvent.phase).toBe('turn')
  const waiting = swap(afterEvent)
  expect(waiting.phase).toBe('discard')
  expect(waiting.discardCount).toBe(1)
  expect(() => swap(waiting)).toThrow(RangeError)
  const ids = waiting.players[second].hand.map((c) => c.id)
  expect(() => step(waiting, { type: 'discard', ids })).toThrow(RangeError)
  const ready = step(waiting, { type: 'discard', ids: ids.slice(0, 1) })
  expect(ready.active).toBe(second)
  expect(ready.phase).toBe('turn')
  expect(ready.players[second].hand).toHaveLength(7)
  expect(() => step(ready, { type: 'discard', ids: ids.slice(1, 2) })).toThrow(
    RangeError,
  )
  expect(swap(ready).active).toBe(g.order[2])
})

test('洪水完整結算後所有達標者立即共同獲勝', () => {
  const g = createGame(seats, 3)
  g.round = 3
  g.preview = 1
  g.events = [1, 2, 3, 4, 5, 0]
  for (const p of g.players.slice(0, 2)) {
    for (const pig of p.pigs) pig.mud = 1
  }
  const end = round(g)
  expect(end.phase).toBe('over')
  expect(end.winners).toEqual([0, 1])
  expect(end.round).toBe(3)
})

test('手牌全被偷走仍可換牌補至四張', () => {
  const g = createGame(seats, 2)
  g.players[g.active].hand = []
  const next = swap(g)
  expect(next.players[g.active].hand).toHaveLength(4)
  expect(next.active).toBe(g.order[1])
})

test.each([
  [4, 1],
  [7, 2],
])('幸運寶箱起手 %i 張要選棄 %i 張，才結束回合', (count, discardCount) => {
  const g = createGame(seats, 10)
  const me = g.players[g.active]
  me.hand.push(...g.deck.splice(0, count - 4))
  me.hand[0].kind = 17
  const pending = step(g, { type: 'play', id: me.hand[0].id, targets: [] })
  expect(pending.phase).toBe('discard')
  expect(pending.active).toBe(g.active)
  expect(pending.discardCount).toBe(discardCount)
  const ids = pending.players[g.active].hand
    .slice(0, discardCount)
    .map((c) => c.id)
  const next = step(pending, { type: 'discard', ids })
  expect(next.active).toBe(g.order[1])
  expect(next.players[g.active].hand).toHaveLength(count === 4 ? 5 : 7)
})

test('用完事件牌庫時重新洗勻六張事件卡', () => {
  const g = createGame(seats, 4)
  g.round = 3
  g.preview = 4
  g.events = [4]
  const next = round(g)
  expect(next.events.slice().sort()).toEqual([0, 1, 2, 3, 4, 5])
  expect(next.events).toEqual(round(g).events)
})

test('以 24,000 次洗牌檢查前四張牌的 24 種相對順序', () => {
  const table = seats.slice(0, 2)
  const frequencies = new Map<string, number>()
  for (let seed = 1; seed <= 24000; seed++) {
    const game = createGame(table, seed)
    const order = game.players[0].hand
      .map((c, i) => ({ id: c.id, i }))
      .sort((a, b) => a.id - b.id)
      .map((c) => c.i)
      .join('')
    frequencies.set(order, (frequencies.get(order) ?? 0) + 1)
  }
  expect(frequencies.size).toBe(24)
  const chiSquare = [...frequencies.values()].reduce(
    (n, v) => n + (v - 1000) ** 2 / 1000,
    0,
  )
  expect(chiSquare).toBeLessThan(41.64)
})
