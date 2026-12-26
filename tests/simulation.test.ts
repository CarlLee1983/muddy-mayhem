import { expect, test } from 'vitest'
import { choose } from '../src/ai'
import { createGame, step } from '../src/game/engine'
import type { Game, Seat } from '../src/game/types'

function checkCards(game: Game) {
  const cards = [...game.deck, ...game.discard]
  for (const p of game.players) {
    cards.push(...p.hand)
    for (const pig of p.pigs) if (pig.gear) cards.push(pig.gear)
  }
  if (cards.length !== 100 || new Set(cards.map((c) => c.id)).size !== 100)
    throw new Error('主牌庫有牌遺失或重複')
}

const games = 2000
const levels = ['easy', 'normal', 'hard'] as const
for (const count of [2, 3, 4, 5, 6]) {
  test(
    count + ' 人局模擬 2,000 局，每一步均保有 100 張牌，最晚第 15 輪結束',
    { timeout: 120000 },
    () => {
      const wins = Array<number>(count).fill(0)
      let rounds = 0
      let shared = 0
      for (let seed = 1; seed <= games; seed++) {
        // Equal difficulty across seats within each game.
        const seats = Array.from({ length: count }, (_, i): Seat => ({
          name: String(i),
          level: levels[seed % levels.length],
          color: '',
          avatar: i,
        }))
        let game = createGame(seats, seed)
        let steps = 0
        try {
          while (game.phase !== 'over') {
            // A turn can require one discard before and one after the main action.
            if (++steps > count * 15 * 3) throw new Error('行動次數超限')
            game = step(game, choose(game))
            checkCards(game)
          }
          if (game.round > 15 || game.round < 1 || !game.winners.length)
            throw new Error('終局錯誤')
        } catch (cause) {
          throw new Error(`seed=${seed}, round=${game.round}, step=${steps}`, {
            cause,
          })
        }
        rounds += game.round
        if (game.winners.length > 1) shared++
        for (const seat of game.winners) wins[seat]++
      }
      expect(wins.reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(games)
      console.log({
        人數: count,
        局數: games,
        平均輪次: rounds / games,
        共同獲勝局數: shared,
        座位勝率含共同獲勝: wins.map(
          (n) => ((100 * n) / games).toFixed(2) + '%',
        ),
      })
    },
  )
}
