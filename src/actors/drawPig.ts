import type { Pose } from './poses'

// Outline, deep shadow, halftone, lit side, reflected light and crest.
const coats = [
  ['#5b1935', '#b84968', '#e77b92', '#ffadba', '#ffc9c6', '#fff1c6'],
  ['#392839', '#866778', '#bea8ad', '#ebe1da', '#fff9eb', '#ffffff'],
  ['#763e3e', '#c7825a', '#edb576', '#ffdc99', '#fff0c6', '#fffdf0'],
  ['#4f2130', '#863e3b', '#ae5a3e', '#d77e4b', '#f2a959', '#ffe495'],
  ['#651837', '#b83766', '#e95481', '#ff889b', '#ffb19e', '#fff0b4'],
  ['#271929', '#3a2942', '#50415c', '#655875', '#897995', '#c3baca'],
]
const mudCoat = [
  '#462032',
  '#632d25',
  '#803e24',
  '#a8582b',
  '#c0773a',
  '#ffbd63',
]
const nose = ['#711e3c', '#ac3651', '#d95369', '#f77988', '#ff99a0', '#ffe4ce']

export function drawPig(
  ctx: CanvasRenderingContext2D,
  avatar: number,
  mud: number,
  pose: Pose,
) {
  const {
    lift = 0,
    crouch = 0,
    ear = 0,
    turn = 0,
    face,
    stride = 0,
    tuck = 0,
    back = false,
    stomp = 0,
  } = pose
  const coat = coats[avatar] ?? coats[0]
  const [ink, dark, shade, base, light, glint] = coat
  const belly = back ? 38 : 39 - lift + Math.round(crouch / 2)
  const head = back ? 35 : 28 - lift + crouch
  const center = 24 + Math.round(turn / 2)
  const flip = back ? -1 : 1
  ctx.clearRect(0, 0, 64, 64)
  function bar(c: string, x: number, y: number, w = 1, h = 1) {
    ctx.fillStyle = c
    ctx.fillRect(x, y, w, h)
  }
  function oval(c: string, x: number, y: number, rx: number, ry: number) {
    for (let i = -ry; i <= ry; i++) {
      const r = Math.floor((rx + 0.5) * Math.sqrt(1 - (i / (ry + 0.5)) ** 2))
      bar(c, x - r, y + i, 2 * r + 1)
    }
  }
  function round(colors: string[], x: number, y: number, w: number, h: number) {
    oval(colors[0], x, y, w, h)
    oval(colors[1], x, y, w - 1, h - 1)
    oval(colors[2], x, y - 1, w - 1, h - 2)
    oval(colors[3], x - 1, y - 2, w - 2, h - 3)
    if (h >= 6)
      oval(colors[4], x - 2, y - Math.floor(h / 3), w - 4, Math.floor(h / 2))
  }
  function spot(x: number, y: number, r: number) {
    oval(mudCoat[1], x, y, r, r - 1)
    oval(mudCoat[3], x, y - 1, r - 1, r - 2)
    bar(mudCoat[5], x - 1, y - r + 1, 2)
  }
  // Contact shadow stays on the ground throughout the jump.
  oval('#48233f45', 32, 56, 23 - lift, 4)
  oval('#42213755', 31, 56, 18 - lift, 2)
  const tail = belly - 11 + (ear < 0 ? -1 : 0)
  if (avatar === 2) {
    round(coat, 55, tail + 4, 4, 4)
  } else {
    for (const [color, r] of [
      [ink, 2],
      [base, 1],
    ] as const) {
      for (const [x, y] of [
        [53, 8],
        [56, 7],
        [58, 6],
        [60, 4],
        [60, 2],
        [59, 0],
        [57, -1],
        [55, 0],
        [54, 2],
        [55, 3],
        [56, 3],
      ])
        oval(color, x, tail + y, r, r)
    }
    bar(glint, 56, tail - 2, 3)
  }
  function leg(x: number, y: number, far = false) {
    const fur = mud === 2 ? mudCoat : coat
    const hoof = back ? y - 5 : y + 5
    oval(ink, x, hoof, 4, 3)
    oval('#84354c', x, hoof, 3, 2)
    bar('#d27a79', x - 2, hoof - 1, 2, 3)
    bar(ink, x, hoof, 1, 3)
    oval(ink, x, y, 5, 5)
    oval(far ? fur[2] : fur[3], x, y, 4, 4)
    oval(far ? fur[1] : fur[2], x + 2, y, 2, 4)
    if (!far) bar(fur[4], x - 3, y - 2, 2, 3)
  }
  const feet = back ? 27 : 50 - lift - tuck
  const stepA = Math.max(0, stomp)
  const stepB = Math.max(0, -stomp)
  leg(14 + stride, feet - 2 - stepB, true)
  leg(37 - stride, feet - 3 - stepA, true)
  round(coat, 34, belly, 23, 15)
  bar(glint, 44, belly - 12, 4)
  bar(glint, 48, belly - 11, 2)
  if (avatar === 1) {
    round(coats[5], 47, belly - 3, 7, 7)
    oval(coats[5][2], 39, belly + 7, 4, 3)
  }
  if (mud) {
    spot(48, belly + 3, 6)
    spot(44, belly + 6, 4)
    spot(51, belly - 4, 2)
    if (mud === 2) {
      spot(37, belly + 3, 11)
      spot(44, belly - 5, 7)
      spot(50, belly - 2, 4)
    }
  }
  leg(48 + stride, feet - 1 - stepB)
  leg(27 - stride, feet + 1 - stepA)
  // Draw the full head in its own integer coordinate system, including mud
  // and accessories. The rolling pose exposes the belly and all four hooves.
  const X = (x: number) => center + x
  const Y = (y: number) => head + flip * y
  const dot = (c: string, x: number, y: number, w = 1, h = 1) =>
    bar(c, X(x), Y(y) - (back ? h - 1 : 0), w, h)
  const disk = (c: string, x: number, y: number, rx: number, ry: number) =>
    oval(c, X(x), Y(y), rx, ry)
  const droop = avatar === 1 ? 4 : 0
  function flap(side: number) {
    const fur = avatar === 1 ? coats[5] : coat
    const tip = ear + droop + (side === 1 ? 1 : -1)
    // Each row specifies the inside and outside edge of the folded ear.
    const rows = [
      [9, 13],
      [8, 15],
      [7, 16],
      [6, 17],
      [5, 18],
      [5, 19],
      [6, 20],
      [8, 21],
      [9, 22],
      [10, 22],
      [11, 21],
      [12, 20],
      [13, 19],
      [14, 18],
      [15, 17],
    ]
    const length = rows.length + tip
    for (let i = 0; i < length; i++) {
      const [l, r] = rows[Math.floor((i * rows.length) / length)]
      const strip = (color: string, a: number, b: number) =>
        dot(color, side === 1 ? a : -b, i - 17, b - a + 1)
      strip(ink, l, r)
      if (i > 0 && r - l > 2) {
        strip(fur[1], l + 1, r - 1)
        if (i < length - 2) strip(fur[2], l + 2, r - 1)
        if (i < length - 4) strip(fur[3], l + 2, r - 2)
        if (i < 5) strip(fur[5], l + 2, l + 3)
        if (i > 3 && i < 10) strip(nose[1], l + 1, l + 3)
      }
    }
  }
  flap(-1)
  dot(ink, -3, -21, 5)
  dot(ink, -1, -20, 5, 4)
  dot(ink, -5, -18, 9, 3)
  dot(base, -2, -20, 4)
  dot(light, 0, -19, 3, 3)
  dot(glint, -4, -17, 4)
  round(coat, center, head, 18, 17)
  disk(base, -1, 4, 17, 10)
  disk(light, -2, 2, 15, 10)
  disk(light, -2, -4, 14, 9)
  disk(glint, -6, -12, 4, 1)
  dot('#fffaf2', -7, -13, 3)
  dot(glint, 0, -13, 3)
  if (avatar === 1) disk(coats[5][2], -9, -4, 7, 8)
  if (mud) {
    spot(X(2), Y(-10), 5)
    spot(X(6), Y(-8), 4)
    spot(X(-4), Y(-8), 2)
    if (mud === 2) {
      spot(X(-6), Y(-10), 5)
      spot(X(-11), Y(-7), 4)
      spot(X(11), Y(6), 5)
      spot(X(5), Y(10), 4)
      spot(X(-10), Y(8), 4)
    }
  }
  flap(1)
  if (avatar === 4) {
    const bow = ['#731442', '#af104c', '#e21f5a', '#ff4176', '#ff7498', '#fff']
    round(bow, X(6), Y(-14), 5, 5)
    round(bow, X(16), Y(-12), 5, 5)
    round(mudCoat, X(11), Y(-13), 3, 3)
    disk('#ffdf64', 11, -13, 2, 2)
    dot('#fff', 5, -17, 2)
    dot('#fff', 15, -15, 2)
  }
  const noseX = -4 + Math.max(-2, turn)
  const brown = '#391428'
  for (const side of [-1, 1]) {
    const x = noseX + side * 7
    const y = side === 1 ? 0 : -1
    disk('#f58490', x + side * 2, y + 5, 3, 2)
    dot('#e95d79', x + side * 2 - 1, y + 5, 1, 2)
    dot('#e95d79', x + side * 2 + 1, y + 4, 1, 2)
    if (
      face === 'blink' ||
      face === 'sleep' ||
      face === 'smile' ||
      (face === 'wink' && side === 1)
    ) {
      const arch = face === 'smile' || face === 'wink' ? -1 : 1
      dot(brown, x - 3, y, 2, 2)
      dot(brown, x + 2, y, 2, 2)
      dot(brown, x - 2, y + arch, 5, 2)
      dot(brown, x - 1, y + 2 * arch, 3, 2)
      continue
    }
    const wide = face === 'shock'
    disk(brown, x, y, wide ? 5 : 4, 5)
    disk('#fffbe4', x, y + 1, wide ? 4 : 3, 4)
    const pupil = x + Math.sign(turn)
    disk(brown, pupil, y, wide ? 2 : 3, wide ? 3 : 4)
    disk('#a2373b', pupil, y + 2, 1, 1)
    dot('white', pupil - 2, y - 3, 2, 2)
    dot('white', pupil + 1, y + 2)
    const brow = avatar === 5 || face === 'angry' ? brown : dark
    if (face === 'angry') {
      for (let i = -3; i <= 3; i++)
        dot(brow, x + side * i, y - 6 - Math.floor(i * 0.8), 2, 3)
    } else {
      dot(brow, x - 2, y - 8, 5, avatar === 5 ? 2 : 1)
      dot(brow, x - side * 3 - 1, y - 7, 3)
    }
  }
  disk(
    brown,
    noseX,
    8,
    face === 'shock' || face === 'smile' ? 3 : 2,
    face === 'shock' ? 4 : 2,
  )
  if (face !== 'shock') dot('#f96a7a', noseX - 1, 9, 3)
  if (avatar === 3) {
    for (const side of [-1, 1]) {
      disk(ink, noseX + side * 5, 7, 2, 3)
      disk('#ffefbe', noseX + side * 5, 7, 1, 2)
      dot('white', noseX + side * 6, 4, 1, 3)
    }
  }
  round(nose, X(noseX), Y(4), 5, 4)
  dot('#fff0de', noseX - 2, 1, 3)
  for (const side of [-1, 1]) dot('#89203d', noseX + side * 2 - 1, 3, 2, 3)
  if (face === 'sleep') {
    const y = 10 + (crouch - 8) * 3
    bar('#344769', 44, y, 8, 2)
    bar('#344769', 44, y + 6, 8, 2)
    for (let i = 0; i < 5; i++) bar('#344769', 49 - i, y + i + 1, 3)
  }
}
