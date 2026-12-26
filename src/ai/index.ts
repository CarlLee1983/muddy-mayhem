import { options } from '../game/effects'
import type { Action, Game, Card, Target, Play } from '../game/types'

function keep({ kind }: Card) {
  if (kind < 4 || kind === 15) return 3
  if (kind === 9) return 0
  return kind < 8 ? 2 : 1
}

// The only information exposed about another hand is its size (for the fox).
export function choose(state: Game): Action {
  const {
    active,
    order,
    round,
    preview,
    sun,
    reversed,
    phase,
    discardCount,
    discardAtStart,
  } = state
  const players = state.players.map((p, i) =>
    i === active ? p : { ...p, hand: new Array<Card>(p.hand.length) },
  )
  return decide({
    active,
    order,
    round,
    preview,
    sun,
    reversed,
    phase,
    discardCount,
    discardAtStart,
    players,
    deck: [],
    discard: [],
    events: [],
    log: [],
    seed: 0,
    winners: [],
  })
}

function decide(g: Game): Action {
  const hand = g.players[g.active].hand
  if (g.phase === 'discard') {
    const sorted = [...hand].sort((a, b) => keep(a) - keep(b))
    return {
      type: 'discard',
      ids: sorted.slice(0, g.discardCount).map((c) => c.id),
    }
  }
  const me = g.players[g.active]
  const need = g.players.map((p) =>
    p.pigs.reduce((sum, pig) => sum + 2 - pig.mud, 0),
  )
  let best: Play | undefined
  let highest = 0
  for (const card of hand) {
    const choices = options(g, card)
    if (!choices.length) continue
    if (me.level === 'easy') {
      const targets = choices[(card.id + g.round - 1) % choices.length]
      return { type: 'play', id: card.id, targets }
    }
    for (const targets of choices) {
      let score = value(g, need, card.kind, targets)
      // Break ties by turn order so earlier seats are not targeted disproportionately.
      const rival = targets.find((t) => t.p !== g.active)
      if (score > 0 && rival) {
        const distance =
          (g.order.indexOf(rival.p) -
            g.order.indexOf(g.active) +
            g.order.length) %
          g.order.length
        score -= distance / 100
      }
      if (score > highest) {
        highest = score
        best = { type: 'play', id: card.id, targets }
      }
    }
  }
  return best ?? { type: 'swap', ids: hand.map((c) => c.id) }
}

function value(g: Game, need: number[], kind: number, targets: Target[]) {
  const me = g.players[g.active]
  const pigs = targets.map((t) => g.players[t.p].pigs[t.i])
  if (kind <= 3 || kind === 16) {
    const gain = (kind === 1 ? 2 : 1) + Number(g.round >= 10)
    const repeated = pigs.length === 2 && pigs[0] === pigs[1]
    const added = repeated
      ? Math.min(2 - pigs[0].mud, 2 * gain)
      : pigs.reduce((sum, pig) => sum + Math.min(2 - pig.mud, gain), 0)
    if (added === need[g.active]) return 100
    const forecast =
      me.level === 'hard' && g.preview === 1
        ? new Set(pigs.filter((p) => !p.mud)).size * 9
        : 0
    // Two baths can earn four mud next round when the carnival starts.
    const saveCombo =
      me.level === 'hard' &&
      g.round === 9 &&
      (kind === 0 || kind === 16) &&
      me.hand.some((c) => c.kind === 16) &&
      me.hand.filter((c) => c.kind === 0).length >= 2
    return added * 10 + Number(kind === 3) + forecast - Number(saveCombo) * 3
  }
  if (kind <= 7) {
    const p = targets[0].p
    if (g.players[p].hits >= 2) return 0
    const power = (kind === 5 ? 2 : 1) - Number(g.sun) - Number(g.round >= 13)
    if (power <= 0) return 0
    const loss = pigs.reduce((sum, pig) => {
      if (kind !== 7 && pig.gear && pig.gear.kind !== 9)
        return sum + (pig.gear.kind === 11 ? -1 : 0.25)
      return sum + Math.min(power, pig.mud)
    }, 0)
    return loss * (need[p] === 1 ? 25 : 7)
  }
  if (kind <= 11) {
    const pig = pigs[0]
    const forecast = me.level === 'hard' ? g.preview : null
    if (forecast === 4) return 0
    const protection =
      kind === 9 ? (forecast === 0 ? 10 : 1) : kind === 8 ? 3 : 5
    return protection + pig.mud * 2 - (pig.gear ? 8 : 0)
  }
  if (kind === 12) return 6 + pigs[0].hp + pigs[1].mud - (pigs[1].gear ? 6 : 0)
  if (kind === 13) return targets[0].p === g.active ? 0 : 4 + pigs[0].hp
  if (kind === 14) return need[targets[0].p] === 1 ? 8 : 4
  if (kind === 15) {
    const gain = pigs[1].mud - pigs[0].mud
    if (gain === need[g.active]) return 100
    return gain * (need[targets[1].p] === 1 ? 35 : 17)
  }
  return kind === 17 ? 7 : 0
}
