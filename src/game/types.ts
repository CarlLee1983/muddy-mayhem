export type Level = 'human' | 'easy' | 'normal' | 'hard'
export type Seat = { name: string; level: Level; avatar: number; color: string }
export type Card = { id: number; kind: number } // zero based CARDS.md row
export type Pig = { mud: number; gear: Card | null; hp: number }
export type Player = Seat & {
  pigs: Pig[]
  hand: Card[]
  hits: number
  stats: {
    played: number
    washed: number
    blocked: number
    attacked: number
    last: boolean
  }
}
export type Target = { p: number; i: number } // player and pig index
export type Play = { type: 'play'; id: number; targets: Target[] }
export type Action = Play | { type: 'swap' | 'discard'; ids: number[] }
export type Game = {
  players: Player[]
  deck: Card[]
  discard: Card[]
  seed: number
  round: number
  active: number
  order: number[]
  events: number[]
  preview: number | null
  sun: boolean
  reversed: boolean
  winners: number[]
  log: string[]
  phase: 'turn' | 'discard' | 'over'
  discardCount: number
  discardAtStart: boolean
}
