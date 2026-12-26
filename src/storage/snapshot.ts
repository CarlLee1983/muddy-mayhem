import { cards, events } from '../cards'
import type { Game, Card } from '../game/types'

export type Snapshot = { game: Game; hidden: boolean }
export const version = 1
const kinds = cards.flatMap(({ count }, kind) => Array(count).fill(kind))
const validInt = (n: number, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(n) && n >= 0 && n <= max

function playable(g: Game) {
  if (!Array.isArray(g?.players)) return false
  const count = g.players.length
  const seat = (i: number) => validInt(i, count - 1)
  if (
    count < 2 ||
    count > 6 ||
    !seat(g.active) ||
    !Array.isArray(g.order) ||
    g.order.length !== count ||
    !g.order.every(seat) ||
    new Set(g.order).size !== count ||
    !validInt(g.seed, 0xffffffff) ||
    !validInt(g.round, 15) ||
    !g.round ||
    !Array.isArray(g.winners) ||
    g.winners.length ||
    !Array.isArray(g.log) ||
    !g.log.every((line) => typeof line === 'string') ||
    !Array.isArray(g.events) ||
    !g.events.length ||
    !g.events.every((i) => validInt(i, events.length - 1)) ||
    g.preview !== (g.round % 3 === 0 ? g.events[0] : null) ||
    typeof g.sun !== 'boolean' ||
    typeof g.reversed !== 'boolean' ||
    typeof g.discardAtStart !== 'boolean'
  )
    return false

  // Each physical card must occur exactly once, including equipped cards.
  const seen = new Set<number>()
  function card(c: Card) {
    if (
      !validInt(c?.id, kinds.length - 1) ||
      kinds[c.id] !== c.kind ||
      seen.has(c.id)
    )
      return false
    seen.add(c.id)
    return true
  }
  const pile = (list: Card[]) => Array.isArray(list) && list.every(card)
  if (!pile(g.deck) || !pile(g.discard)) return false
  for (const p of g.players) {
    if (
      typeof p?.name !== 'string' ||
      typeof p.color !== 'string' ||
      !validInt(p.avatar, 5) ||
      !['human', 'easy', 'normal', 'hard'].includes(p.level) ||
      !validInt(p.hits) ||
      !pile(p.hand) ||
      !Array.isArray(p.pigs) ||
      p.pigs.length !== (count === 2 ? 4 : count <= 4 ? 3 : 2) ||
      typeof p.stats?.last !== 'boolean' ||
      ![
        p.stats.played,
        p.stats.washed,
        p.stats.attacked,
        p.stats.blocked,
      ].every((n) => validInt(n))
    )
      return false
    for (const pig of p.pigs) {
      if (!validInt(pig?.mud, 2)) return false
      if (
        pig.gear === null
          ? pig.hp !== 0
          : !card(pig.gear) ||
            pig.gear.kind < 8 ||
            pig.gear.kind > 11 ||
            !validInt(pig.hp, pig.gear.kind === 10 ? 2 : 1) ||
            pig.hp === 0
      )
        return false
    }
  }
  if (seen.size !== kinds.length || !g.players.some((p) => p.level === 'human'))
    return false
  const hand = g.players[g.active].hand.length
  return g.phase === 'turn'
    ? g.discardCount === 0 && !g.discardAtStart && hand <= 7
    : g.phase === 'discard' &&
        hand > 0 &&
        g.discardCount === Math.max(g.discardAtStart ? 0 : 1, hand - 7) &&
        g.discardCount > 0
}

export function restore(value: unknown): Snapshot | null {
  const data = value as Snapshot & { version: number }
  if (
    data?.version !== version ||
    typeof data.hidden !== 'boolean' ||
    !playable(data.game)
  )
    return null
  return { game: data.game, hidden: data.hidden }
}
