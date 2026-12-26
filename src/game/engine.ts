import { cards, events } from '../cards'
import { event, options, play } from './effects'
import type { Action, Game, Seat } from './types'

function random(g: Game, n: number) {
  g.seed = (Math.imul(g.seed, 1664525) + 1013904223) >>> 0
  return Math.floor((g.seed / 0x100000000) * n)
}

function shuffle<T>(g: Game, pile: T[]) {
  for (let i = pile.length - 1; i > 0; i--) {
    const j = random(g, i + 1)
    const item = pile[i]
    pile[i] = pile[j]
    pile[j] = item
  }
}

export function createGame(seats: Seat[], seed: number): Game {
  const count = seats.length
  if (count < 2 || count > 6) throw new RangeError('seat count')
  const pigs = count === 2 ? 4 : count <= 4 ? 3 : 2
  let id = 0
  const g: Game = {
    players: seats.map((seat) => ({
      ...seat,
      hand: [],
      hits: 0,
      pigs: Array.from({ length: pigs }, () => ({ mud: 0, gear: null, hp: 0 })),
      stats: { played: 0, washed: 0, blocked: 0, attacked: 0, last: false },
    })),
    deck: cards.flatMap(({ count }, kind) =>
      Array.from({ length: count }, () => ({ id: id++, kind })),
    ),
    discard: [],
    events: events.map((_, i) => i),
    seed,
    round: 1,
    active: 0,
    order: [],
    preview: null,
    sun: false,
    reversed: false,
    winners: [],
    log: [],
    phase: 'turn',
    discardCount: 0,
    discardAtStart: false,
  }
  shuffle(g, g.deck)
  shuffle(g, g.events)
  g.active = random(g, count)
  g.order = seats.map((_, i) => (g.active + i) % count)
  for (const p of g.players) p.hand = g.deck.splice(0, 4)
  return g
}

function draw(g: Game, p: number, n: number) {
  for (let i = 0; i < n; i++) {
    if (!g.deck.length) {
      g.deck = g.discard
      g.discard = []
      shuffle(g, g.deck)
    }
    g.players[p].hand.push(g.deck.shift()!)
  }
}

function won(g: Game) {
  g.winners = g.players.flatMap((p, i) =>
    p.pigs.every((pig) => pig.mud === 2) ? [i] : [],
  )
  if (g.winners.length) g.phase = 'over'
  return g.winners.length > 0
}

export function step(state: Game, action: Action): Game {
  if (state.phase === 'over') throw new RangeError('game over')
  const g: Game = {
    ...state,
    deck: state.deck.slice(),
    discard: state.discard.slice(),
    order: state.order.slice(),
    events: state.events.slice(),
    log: state.log.slice(),
    players: state.players.map((p) => ({
      ...p,
      hand: p.hand.slice(),
      stats: { ...p.stats },
      pigs: p.pigs.map((pig) => ({ ...pig })),
    })),
  }
  if ((g.phase === 'discard') !== (action.type === 'discard'))
    throw new RangeError('phase')
  const me = g.players[g.active]
  if (action.type === 'play') {
    const index = me.hand.findIndex((c) => c.id === action.id)
    const card = me.hand[index]
    if (
      !card ||
      !options(g, card).some(
        (choice) =>
          choice.length === action.targets.length &&
          choice.every(
            ({ p, i }, j) =>
              p === action.targets[j].p && i === action.targets[j].i,
          ),
      )
    )
      throw new RangeError('play')
    me.hand.splice(index, 1)
    play(
      g,
      card,
      action.targets,
      (p, n) => draw(g, p, n),
      (n) => random(g, n),
    )
    const targets = action.targets.map(
      ({ p, i }) => g.players[p].name + (i >= 0 ? ` #${i + 1}` : ''),
    )
    g.log.push(
      [`${me.name} 打出${cards[card.kind].name}`, ...targets].join(' → '),
    )
    if (won(g)) return g
  } else {
    const selected = me.hand.filter((c) => action.ids.includes(c.id))
    if (
      (!selected.length && me.hand.length) ||
      selected.length !== action.ids.length
    ) {
      throw new RangeError('selection')
    }
    me.hand = me.hand.filter((c) => !action.ids.includes(c.id))
    g.discard.push(...selected)
    if (action.type === 'swap') {
      draw(g, g.active, selected.length)
      g.log.push(`${me.name} 換牌 ${selected.length} 張`)
    } else {
      if (selected.length !== g.discardCount)
        throw new RangeError('discard count')
      g.discardCount = 0
      g.phase = 'turn'
      g.log.push(`${me.name} 棄牌 ${selected.length} 張`)
      if (g.discardAtStart) {
        g.discardAtStart = false
        return g
      }
    }
  }
  g.discardCount = Math.max(g.discardCount, me.hand.length - 7)
  if (g.discardCount) {
    g.phase = 'discard'
    return g
  }
  draw(g, g.active, 4 - me.hand.length)
  const next = g.order.indexOf(g.active) + 1
  if (next < g.order.length) {
    g.active = g.order[next]
  } else {
    if (g.reversed) g.order.reverse()
    g.reversed = g.sun = false
    if (g.preview !== null) {
      const kind = g.preview
      g.events.shift()
      g.preview = null
      event(
        g,
        kind,
        (p, n) => draw(g, p, n),
        (n) => random(g, n),
      )
      g.log.push(events[kind].name)
      if (won(g)) return g
      if (!g.events.length) {
        g.events = events.map((_, i) => i)
        shuffle(g, g.events)
      }
      g.sun = kind === 2
      g.reversed = kind === 5
      if (g.reversed) g.order.reverse()
    }
    const scores = g.players.map((p) =>
      p.pigs.reduce((sum, pig) => sum + pig.mud, 0),
    )
    if (g.round === 15) {
      const best = Math.max(...scores)
      g.winners = scores.flatMap((score, i) => (score === best ? [i] : []))
      g.phase = 'over'
      return g
    }
    const lowest = Math.min(...scores)
    if (scores.indexOf(lowest) === scores.lastIndexOf(lowest)) {
      g.players[scores.indexOf(lowest)].stats.last = true
    }
    g.round++
    g.preview = g.round % 3 === 0 ? g.events[0] : null
    g.active = g.order[0]
  }
  const player = g.players[g.active]
  player.hits = 0
  if (player.hand.length > 7) {
    g.phase = 'discard'
    g.discardAtStart = true
    g.discardCount = player.hand.length - 7
  }
  return g
}
