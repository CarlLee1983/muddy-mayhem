// Offsets are in sprite pixels. Positive lift raises the feet as well as the torso.
export type Pose = {
  lift?: number
  crouch?: number
  turn?: number
  ear?: number
  stride?: number
  tuck?: number
  face?: 'blink' | 'sleep' | 'smile' | 'shock' | 'angry' | 'wink'
  back?: boolean
  stomp?: number
}
type Clip = [duration: number, pose: Pose][]
const breathe: Pose = { crouch: -1 }
const nap: Pose = { crouch: 9, face: 'sleep', ear: 4, tuck: 3 }
const peek: Pose = { turn: 5, ear: -2 }
const leap: Pose = { lift: 6, ear: 2, tuck: 4, face: 'smile' }
const belly: Pose = { back: true, face: 'smile', tuck: 4 }
const stomp: Pose = { face: 'angry', ear: -2 }
const grin: Pose = { face: 'wink', turn: 2 }
const shake: Pose = { face: 'blink', crouch: 1 }
export const clips: Record<string, Clip> = {
  idle: [
    [700, {}],
    [540, breathe],
    [130, { face: 'blink' }],
    [670, {}],
    [420, breathe],
    [100, { ear: -3 }],
    [100, { ear: 1 }],
    [640, {}],
  ],
  look: [
    [130, {}],
    [480, { turn: -3, ear: 1 }],
    [120, { face: 'blink' }],
    [140, { turn: 2 }],
    [600, peek],
    [140, { turn: 2 }],
  ],
  sleep: [
    [780, nap],
    [660, { ...nap, crouch: 8, ear: 3 }],
  ],
  jump: [
    [110, { crouch: 4 }],
    [80, { ...leap, lift: 3, ear: -2 }],
    [170, leap],
    [80, { ...leap, lift: 4, ear: -1 }],
    [110, { crouch: 3, face: 'smile' }],
    [150, {}],
  ],
  roll: [
    [100, { crouch: 4 }],
    [100, { ...nap, turn: -2, face: 'smile' }],
    [100, { ...belly, turn: -3, stride: -2 }],
    [110, { ...belly, stride: 3 }],
    [100, { ...belly, turn: 4, stride: -3 }],
    [110, { ...nap, turn: 4, face: 'smile' }],
    [100, { crouch: 4, ear: 3, face: 'smile' }],
    [130, {}],
  ],
  shock: [
    [70, { crouch: 2, face: 'blink' }],
    [150, { lift: 6, face: 'shock', ear: -2, stride: 3 }],
    [100, { lift: 3, face: 'shock', ear: 2 }],
    [150, { crouch: 3, face: 'shock' }],
    [210, { face: 'shock' }],
    [100, {}],
  ],
  shake: [0, -4, 0, 5, 0, -4, 0, 5, 0].map((turn, i) => [
    80,
    { ...shake, turn, ear: i % 2 ? 3 : -3 },
  ]),
  angry: [
    [150, { ...stomp, stomp: 5 }],
    [110, { ...stomp, crouch: 3, ear: 2 }],
    [150, stomp],
    [150, { ...stomp, stomp: -5 }],
    [110, { ...stomp, crouch: 3, ear: 2 }],
    [180, stomp],
  ],
  defend: [
    [90, { crouch: 2 }],
    [130, grin],
    [160, { ...grin, crouch: -2, ear: -2, stomp: 5 }],
    [280, grin],
    [100, {}],
  ],
  win: [
    [130, { crouch: 3, face: 'smile' }],
    [130, { ...leap, turn: -2, stride: 3 }],
    [130, { ...leap, lift: 3, turn: -2, ear: -2 }],
    [100, { crouch: 2, face: 'smile' }],
    [130, { ...leap, turn: 4, stride: -3 }],
    [130, { ...leap, lift: 3, turn: 4, ear: -2 }],
  ],
  walk: [
    [140, { stride: 3 }],
    [120, { ...breathe, stomp: 3, ear: 1 }],
    [140, { stride: -3 }],
    [120, { ...breathe, stomp: -3, ear: 1 }],
  ],
}
