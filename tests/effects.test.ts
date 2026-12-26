import { expect, it } from 'vitest'
import { event, options, play } from '../src/game/effects'
import type { Game, Pig, Target } from '../src/game/types'

const own = { p: 0, i: 0 }
const other = { p: 0, i: 1 }
const enemy = { p: 1, i: 0 }
const second = { p: 1, i: 1 }

function fixture() {
  let id = 0
  const card = (kind: number) => ({ id: id++, kind })
  const game: Game = {
    players: Array.from({ length: 5 }, (_, i) => ({
      name: String(i),
      level: 'human',
      color: '',
      avatar: i,
      pigs: [0, 1].map((): Pig => ({ mud: 0, gear: null, hp: 0 })),
      hand: [],
      hits: 0,
      stats: { played: 0, washed: 0, blocked: 0, attacked: 0, last: false },
    })),
    deck: [],
    discard: [],
    seed: 1,
    round: 1,
    active: 0,
    order: [0, 1, 2, 3, 4],
    events: [],
    preview: null,
    sun: false,
    reversed: false,
    discardAtStart: false,
    winners: [],
    log: [],
    phase: 'turn',
    discardCount: 0,
  }
  const draw = (p: number, n: number) => {
    for (let i = 0; i < n; i++) game.players[p].hand.push(card(5))
  }
  const random = (n: number) => n - 1
  const use = (kind: number, ...targets: Target[]) =>
    play(game, card(kind), targets, draw, random)
  const trigger = (kind: number) => event(game, kind, draw, random)
  const choices = (kind: number) => options(game, card(kind))
  const [me, rival] = game.players
  return { game, me, rival, use, trigger, choices, card }
}

it('泥巴浴只選自家小豬，泥巴狂歡節從第十輪開始加成，上限為二', () => {
  const { game, me, choices, use } = fixture()
  expect(choices(0)).toEqual([[own], [other]])
  game.round = 9
  use(0, own)
  expect(me.pigs[0].mud).toBe(1)
  game.round = 10
  use(0, other)
  use(0, own)
  expect(me.pigs.map((pig) => pig.mud)).toEqual([2, 2])
  expect(game.discard).toHaveLength(3)
  expect(me.stats.played).toBe(3)
})

it('泥巴飛濺須選兩隻不同小豬，超級泥巴浴加二，偷偷打滾額外抽一張', () => {
  const { me, choices, use } = fixture()
  expect(choices(2)).toEqual([
    [own, other],
    [other, own],
  ])
  use(1, own)
  expect(me.pigs[0].mud).toBe(2)
  use(2, own, other)
  expect(me.pigs.map((pig) => pig.mud)).toEqual([2, 1])
  use(3, other)
  expect(me.hand).toHaveLength(1)
  expect(me.pigs[1].mud).toBe(2)
})

it('灑水器須選同一對手的兩隻，只算一次成功攻擊，第二次後自家牧場免疫敵方清洗', () => {
  const { rival, choices, use } = fixture()
  rival.pigs.forEach((pig) => (pig.mud = 2))
  expect(choices(6)).toHaveLength(8)
  expect(choices(6)).toContainEqual([enemy, second])
  expect(choices(4)).not.toContainEqual([own])
  use(6, enemy, second)
  expect(rival.pigs.map((pig) => pig.mud)).toEqual([1, 1])
  expect(rival.hits).toBe(1)
  use(4, enemy)
  expect(rival.hits).toBe(2)
  use(5, second)
  expect(rival.pigs[1].mud).toBe(1)
})

it('堅固豬舍抵擋兩次，清洗降為零時泡泡浴不能拆除裝備', () => {
  const { game, rival, use } = fixture()
  game.active = 1
  use(8, enemy)
  use(10, enemy)
  expect(game.discard.map((c) => c.kind)).toEqual([8])
  game.active = 0
  const pig = rival.pigs[0]
  pig.mud = 2
  game.round = 13
  use(7, enemy)
  expect(pig.hp).toBe(2)
  use(5, enemy)
  expect(pig.hp).toBe(1)
  use(5, enemy)
  expect(pig.gear).toBeNull()
  expect(rival.hits).toBe(0)
  expect(rival.stats.blocked).toBe(2)
  use(5, enemy)
  expect(pig.mud).toBe(1)
})

it('彈跳護盾每張清洗最多反彈一次，並列時隨機挑一隻，再遇護盾也不連鎖', () => {
  const { game, me, rival, use } = fixture()
  me.pigs.forEach((pig) => (pig.mud = 2))
  game.active = 1
  use(11, enemy)
  use(11, second)
  game.active = 0
  use(6, enemy, second)
  expect(me.pigs.map((pig) => pig.mud)).toEqual([2, 1])
  expect(rival.pigs.every((pig) => !pig.gear)).toBe(true)
  use(11, own)
  game.active = 1
  use(11, enemy)
  rival.pigs[0].mud = 2
  game.active = 0
  use(5, enemy)
  expect(me.pigs[0].gear).toBeNull()
  expect(me.pigs[0].mud).toBe(2)
  expect(rival.pigs[0].mud).toBe(2)
})

it('只有雨傘可擋雷陣雨，雨傘不能擋敵方，泡泡浴先拆除斗篷', () => {
  const { game, rival, use, trigger } = fixture()
  game.active = 1
  use(8, enemy)
  use(9, second)
  rival.pigs.forEach((pig) => (pig.mud = 2))
  rival.hits = 2
  game.active = 0
  trigger(0)
  expect(rival.pigs.map((pig) => pig.mud)).toEqual([1, 2])
  expect(rival.pigs.map((pig) => pig.hp)).toEqual([1, 1])
  rival.hits = 0
  use(4, second)
  use(7, enemy)
  expect(rival.pigs.map((pig) => pig.mud)).toEqual([0, 1])
  expect(rival.pigs[0].gear).toBeNull()
  expect(rival.pigs[1].gear?.kind).toBe(9)
})

it('工具小偷保留剩餘防禦次數，小型龍捲風摧毀裝備後抽牌', () => {
  const { game, me, rival, use, choices } = fixture()
  expect(choices(12)).toEqual([])
  game.active = 1
  use(10, enemy)
  game.active = 0
  use(4, enemy)
  use(9, own)
  expect(choices(12)).toEqual([
    [enemy, own],
    [enemy, other],
  ])
  use(12, enemy, own)
  expect(rival.pigs[0].gear).toBeNull()
  expect(me.pigs[0].gear?.kind).toBe(10)
  expect(me.pigs[0].hp).toBe(1)
  expect(choices(13)).toEqual([[own]])
  use(13, own)
  expect(me.pigs[0].gear).toBeNull()
  expect(game.discard.map((c) => c.kind)).toEqual([4, 12, 9, 13, 10])
  expect(me.hand).toHaveLength(1)
})

it('調皮狐狸只能選有手牌的對手，隨機取得原牌', () => {
  const { me, rival, card, choices, use } = fixture()
  expect(choices(14)).toEqual([])
  const stolen = card(3)
  rival.hand.push(card(1), stolen)
  expect(choices(14)).toEqual([[enemy]])
  use(14, enemy)
  expect(me.hand).toEqual([stolen])
  expect(rival.hand.map((c) => c.kind)).toEqual([1])
})

it('泥巴交換穿過防禦，但不允許降低生氣小豬的泥巴值', () => {
  const { game, rival, me, use, choices } = fixture()
  game.active = 1
  use(8, enemy)
  rival.pigs[0].mud = 2
  game.active = 0
  rival.hits = 2
  expect(choices(15)).not.toContainEqual([own, enemy])
  expect(choices(15)).toContainEqual([own, second])
  rival.hits = 0
  expect(choices(15)).toContainEqual([own, enemy])
  use(15, own, enemy)
  expect(me.pigs[0].mud).toBe(2)
  expect(rival.pigs[0].mud).toBe(0)
  expect(rival.pigs[0].gear?.kind).toBe(8)
  expect(rival.hits).toBe(0)
})

it('雙倍快樂需接一或兩張普通泥巴浴，可重複選同一隻，其他牌保留', () => {
  const { me, game, use, choices, card } = fixture()
  me.hand.push(card(1))
  expect(choices(16)).toEqual([])
  me.hand.push(card(0))
  expect(choices(16)).toEqual([[own], [other]])
  me.hand.push(card(0))
  expect(choices(16)).toContainEqual([own, own])
  use(16, own, own)
  expect(me.pigs[0].mud).toBe(2)
  expect(me.hand.map((c) => c.kind)).toEqual([1])
  expect(game.discard.map((c) => c.kind)).toEqual([16, 0, 0])
  expect(me.stats.played).toBe(3)
})

it('幸運寶箱不需目標，抽三張後等待玩家選一張棄牌', () => {
  const { me, game, use, choices } = fixture()
  expect(choices(17)).toEqual([[]])
  use(17)
  expect(me.hand).toHaveLength(3)
  expect(game.discardCount).toBe(1)
})

it('泥漿洪水和農場嘉年華影響每個牧場，暴風來襲每人最多掉一件裝備', () => {
  const { game, me, use, trigger } = fixture()
  use(9, own)
  use(8, other)
  game.active = 1
  use(10, enemy)
  me.pigs[0].mud = 2
  trigger(1)
  expect(me.pigs[0].mud).toBe(2)
  expect(game.players.map((player) => player.pigs[1].mud)).toEqual([
    1, 1, 1, 1, 1,
  ])
  trigger(3)
  expect(game.players.map((player) => player.hand.length)).toEqual([
    1, 1, 1, 1, 1,
  ])
  trigger(4)
  expect(game.discard.map((c) => c.kind)).toEqual([8, 10])
  expect(me.pigs[0].gear?.kind).toBe(9)
})

it('烈日與第十三輪的減免可疊加，降雨也受狂歡節影響', () => {
  const { game, rival, use, trigger } = fixture()
  game.sun = true
  rival.pigs[0].mud = 2
  use(5, enemy)
  expect(rival.pigs[0].mud).toBe(1)
  game.round = 13
  use(5, enemy)
  expect(rival.hits).toBe(1)
  game.sun = false
  trigger(0)
  expect(rival.pigs[0].mud).toBe(1)
})

it('防水斗篷一次擋掉高壓水槍，第二次攻擊才會扣泥巴值', () => {
  const { game, rival, use } = fixture()
  game.active = 1
  use(8, enemy)
  rival.pigs[0].mud = 2
  game.active = 0
  use(5, enemy)
  expect(rival.pigs[0].gear).toBeNull()
  expect(rival.pigs[0].mud).toBe(2)
  use(5, enemy)
  expect(rival.pigs[0].mud).toBe(0)
  use(4, enemy)
  expect(rival.hits).toBe(1)
})
