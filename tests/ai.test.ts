import { expect, test } from 'vitest'
import { choose } from '../src/ai'
import { createGame } from '../src/game/engine'
import type { Seat } from '../src/game/types'

function position(level: Seat['level'], ...kinds: number[]) {
  const game = createGame(
    Array.from({ length: 3 }, (_, i) => ({
      name: String(i),
      level,
      color: '',
      avatar: i,
    })),
    42,
  )
  game.active = 0
  game.order = [0, 1, 2]
  game.players[0].hand = kinds.map((kind, id) => ({ kind, id }))
  return game
}

test('超過手牌上限時，依指定張數棄牌並保留泥巴浴', () => {
  const game = position('hard', 0, 9, 9, 1, 2, 3, 4, 5, 6)
  game.phase = 'discard'
  game.discardCount = 2
  expect(choose(game)).toEqual({ type: 'discard', ids: [1, 2] })
})

for (const level of ['easy', 'normal', 'hard'] as const) {
  test(level + ' 只讀本人的手牌及公開資訊，決策可重現', () => {
    const game = position(level, 0, 1, 2, 3)
    const expected = choose(game)
    expect(expected.type).toBe('play')
    const hidden = () => {
      throw new Error('讀取隱藏資訊')
    }
    for (const name of ['seed', 'deck', 'events', 'log'])
      Object.defineProperty(game, name, { get: hidden })
    for (const rival of game.players.slice(1)) {
      rival.hand = new Proxy(rival.hand, {
        get(hand, key) {
          return key === 'length' ? hand.length : hidden()
        },
      })
    }
    expect(choose(game)).toEqual(expected)
  })
}

test('普通難度阻止即將獲勝的對手，有機會直接獲勝時優先取勝', () => {
  const game = position('normal', 0, 5)
  const [me, , leader] = game.players
  leader.pigs.forEach((pig, i) => (pig.mud = i ? 2 : 1))
  expect(choose(game)).toEqual({
    type: 'play',
    id: 1,
    targets: [{ p: 2, i: 1 }],
  })
  me.pigs.forEach((pig, i) => (pig.mud = i === 2 ? 1 : 2))
  expect(choose(game)).toEqual({
    type: 'play',
    id: 0,
    targets: [{ p: 0, i: 2 }],
  })
})

test('困難難度預見泥漿洪水，優先讓最後一隻乾淨小豬也沾滿泥巴', () => {
  const game = position('hard', 0)
  game.round = 3
  game.players[0].pigs[0].mud = 1
  game.players[0].pigs[1].mud = 1
  game.preview = 1
  expect(choose(game)).toEqual({
    type: 'play',
    id: 0,
    targets: [{ p: 0, i: 2 }],
  })
})

test('預告降雨時，困難難度優先使用小豬雨傘保護泥巴之王', () => {
  const game = position('hard', 8, 9)
  game.players[0].pigs[2].mud = 2
  game.preview = 0
  expect(choose(game)).toEqual({
    type: 'play',
    id: 1,
    targets: [{ p: 0, i: 2 }],
  })
})

test('困難難度利用雙倍快樂搭配兩張泥巴浴，讓兩隻小豬同時達標', () => {
  const game = position('hard', 0, 16, 0)
  game.players[0].pigs.forEach((p, i) => (p.mud = i ? 1 : 2))
  expect(choose(game)).toEqual({
    type: 'play',
    id: 1,
    targets: [
      { p: 0, i: 1 },
      { p: 0, i: 2 },
    ],
  })
})

test('普通難度會用工具小偷將對手的裝備裝到自己的泥巴之王身上', () => {
  const game = position('normal', 12)
  game.players[0].pigs[2].mud = 2
  game.players[1].pigs[1].gear = { kind: 10, id: 90 }
  expect(choose(game)).toEqual({
    type: 'play',
    id: 0,
    targets: [
      { p: 1, i: 1 },
      { p: 0, i: 2 },
    ],
  })
})

test('泥巴交換可以立刻獲勝時，優先於幸運寶箱和調皮狐狸', () => {
  const game = position('normal', 17, 14, 15)
  game.players[0].pigs[0].mud = 2
  game.players[0].pigs[2].mud = 2
  game.players[1].pigs[2].mud = 2
  expect(choose(game)).toEqual({
    type: 'play',
    id: 2,
    targets: [
      { p: 0, i: 1 },
      { p: 1, i: 2 },
    ],
  })
})

test('同等威脅的目標依行動順序優先攻擊下一位，避免集中攻擊第一席', () => {
  const game = position('normal', 5)
  game.active = 1
  game.order = [1, 2, 0]
  game.players[1].hand = game.players[0].hand
  game.players[0].pigs[0].mud = 2
  game.players[2].pigs[0].mud = 2
  expect(choose(game)).toEqual({
    type: 'play',
    id: 0,
    targets: [{ p: 2, i: 0 }],
  })
})
test('簡單難度不會每輪都只替第一隻小豬增加泥巴', () => {
  const game = position('easy', 0)
  game.round = 2
  expect(choose(game)).toEqual({
    type: 'play',
    id: 0,
    targets: [{ p: 0, i: 1 }],
  })
})

test('困難難度在泥巴狂歡節前一輪先用超級泥巴浴，保留下一回合能獲勝的組合', () => {
  const game = position('hard', 0, 16, 0, 1)
  game.round = 9
  expect(choose(game)).toEqual({
    type: 'play',
    id: 3,
    targets: [{ p: 0, i: 0 }],
  })
})
