import { expect, test } from 'vitest'
import { createGame, step } from '../src/game/engine'
import { restore } from '../src/storage/snapshot'

const game = createGame(
  [
    { name: '粉粉', level: 'human', avatar: 0, color: '#e76879' },
    { name: '花花', level: 'easy', avatar: 1, color: '#388cd6' },
  ],
  42,
)
const next = step(game, {
  type: 'swap',
  ids: [game.players[game.active].hand[0].id],
})

test('換牌後保留手牌、牌序、交接設定與對局進度', () => {
  const snapshot = { game: next, hidden: true }
  expect(restore({ version: 1, ...snapshot })).toEqual(snapshot)
})

test('過期、損毀或已結束的存檔不能續玩', () => {
  const snapshot = { version: 1, game, hidden: false }
  expect(restore({ ...snapshot, version: 2 })).toBeNull()
  expect(restore({ ...snapshot, hidden: undefined })).toBeNull()
  for (const change of [
    { active: 2 },
    { phase: 'over' },
    { deck: [] },
    { events: [999] },
    { players: [{ ...game.players[0], pigs: [null] }, game.players[1]] },
    { phase: 'discard', discardCount: 7 },
  ]) {
    expect(restore({ ...snapshot, game: { ...game, ...change } })).toBeNull()
  }
})
