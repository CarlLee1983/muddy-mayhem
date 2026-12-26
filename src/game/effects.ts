import type { Card, Game, Pig, Player, Target } from './types'

type Draw = (p: number, n: number) => void
type RandomIndex = (n: number) => number

export function options(g: Game, card: Card): Target[][] {
  const own = g.players[g.active].pigs.map((_, i) => ({ p: g.active, i }))
  const enemies = g.players.flatMap((player, p) =>
    p === g.active ? [] : player.pigs.map((_, i) => ({ p, i })),
  )
  const pairs = (list: Target[]) =>
    list.flatMap((a) =>
      list.filter((b) => b.p === a.p && a.i !== b.i).map((b) => [a, b]),
    )
  if (card.kind === 2) return pairs(own)
  if (card.kind === 6) return pairs(enemies)
  if (card.kind >= 4 && card.kind <= 7) return enemies.map((t) => [t])
  const equipped = (t: Target) => g.players[t.p].pigs[t.i].gear
  if (card.kind === 12)
    return enemies.filter(equipped).flatMap((a) => own.map((b) => [a, b]))
  if (card.kind === 13)
    return [...own, ...enemies].filter(equipped).map((t) => [t])
  if (card.kind === 14)
    return enemies
      .filter((t) => !t.i && g.players[t.p].hand.length)
      .map((t) => [t])
  if (card.kind === 15) {
    const allowed = (a: Target, b: Target) =>
      g.players[a.p].hits < 2 ||
      g.players[a.p].pigs[a.i].mud <= g.players[b.p].pigs[b.i].mud
    return own.flatMap((a) =>
      enemies.filter((b) => allowed(a, b) && allowed(b, a)).map((b) => [a, b]),
    )
  }
  if (card.kind === 16) {
    const baths = g.players[g.active].hand.filter((c) => c.kind === 0).length
    if (!baths) return []
    if (baths >= 2) return own.flatMap((a) => [[a], ...own.map((b) => [a, b])])
  }
  if (card.kind === 17) return [[]]
  return own.map((t) => [t])
}

function removeGear(g: Game, pig: Pig) {
  if (pig.gear) g.discard.push(pig.gear)
  pig.gear = null
  pig.hp = 0
}

function washPower(g: Game, amount: number) {
  return Math.max(0, amount - Number(g.round >= 13) - Number(g.sun))
}

function block(g: Game, owner: Player, pig: Pig) {
  const kind = pig.gear?.kind
  if (kind === undefined || kind === 9) return false
  owner.stats.blocked++
  if (--pig.hp === 0) removeGear(g, pig)
  return true
}

function wash(pig: Pig, power: number, attacker: Player) {
  if (!pig.mud) return false
  pig.mud = Math.max(0, pig.mud - power)
  attacker.stats.washed++
  return true
}

export function play(
  g: Game,
  card: Card,
  targets: Target[],
  draw: Draw,
  rand: RandomIndex,
) {
  const me = g.players[g.active]
  me.stats.played++
  const pigs = targets.map((t) => g.players[t.p].pigs[t.i])
  const kind = card.kind
  if (kind >= 8 && kind <= 11) {
    removeGear(g, pigs[0])
    pigs[0].gear = card
    pigs[0].hp = kind === 10 ? 2 : 1
    return
  }
  g.discard.push(card)
  if (kind === 16) {
    for (const target of targets) {
      const [bath] = me.hand.splice(
        me.hand.findIndex((c) => c.kind === 0),
        1,
      )
      play(g, bath, [target], draw, rand)
    }
  } else if (kind <= 3) {
    const gain = (kind === 1 ? 2 : 1) + Number(g.round >= 10)
    for (const pig of pigs) pig.mud = Math.min(2, pig.mud + gain)
    if (kind === 3) draw(g.active, 1)
  } else if (kind <= 7) {
    const rival = g.players[targets[0].p]
    const power = washPower(g, kind === 5 ? 2 : 1)
    if (!power || rival.hits >= 2) return
    let hit = false
    let reflect = false
    for (const pig of pigs) {
      if (kind === 7) removeGear(g, pig)
      if (pig.gear?.kind === 11) reflect = true
      if (!block(g, rival, pig) && wash(pig, power, me)) hit = true
    }
    if (reflect && me.hits < 2) {
      const max = Math.max(...me.pigs.map((pig) => pig.mud))
      const top = me.pigs.filter((pig) => pig.mud === max)
      const target = top[rand(top.length)]
      if (!block(g, me, target) && wash(target, power, rival))
        me.stats.attacked++
    }
    if (hit) {
      rival.hits++
      rival.stats.attacked++
    }
  } else if (kind === 12) {
    const [source, destination] = pigs
    removeGear(g, destination)
    destination.gear = source.gear
    destination.hp = source.hp
    source.gear = null
    source.hp = 0
  } else if (kind === 13) {
    removeGear(g, pigs[0])
    draw(g.active, 1)
  } else if (kind === 14) {
    const hand = g.players[targets[0].p].hand
    me.hand.push(...hand.splice(rand(hand.length), 1))
  } else if (kind === 15) {
    const [a, b] = pigs
    ;[a.mud, b.mud] = [b.mud, a.mud]
  } else if (kind === 17) {
    draw(g.active, 3)
    g.discardCount = 1
  }
}

export function event(g: Game, kind: number, draw: Draw, rand: RandomIndex) {
  // 烈日當空和香蕉皮危機的下一輪狀態由引擎在輪次交替時設定。
  for (const [p, player] of g.players.entries()) {
    if (kind === 0 && washPower(g, 1)) {
      for (const pig of player.pigs) {
        if (pig.gear?.kind === 9) player.stats.blocked++
        else pig.mud = Math.max(0, pig.mud - 1)
      }
    } else if (kind === 1) {
      for (const pig of player.pigs) pig.mud = Math.min(2, pig.mud + 1)
    } else if (kind === 3) {
      draw(p, 1)
    } else if (kind === 4) {
      const equipped = player.pigs.filter((pig) => pig.gear)
      if (equipped.length) removeGear(g, equipped[rand(equipped.length)])
    }
  }
}
