import { useEffect, useRef } from 'react'
import type { Graphics } from 'pixi.js'
import './effects.css'

export type Cue = {
  kind: number
  event?: number
  blocked?: boolean
  broken?: boolean
  victory?: boolean
  x?: number
  y?: number
}

const colors = [0xffdb57, 0xff8c96, 0x67ecdc, 0xfdffed, 0xc7a2ff]
const { round, sin, cos, PI } = Math

function star(g: Graphics, x: number, y: number, r: number, color: number) {
  if (r < 1) return
  const a = round(x),
    b = round(y),
    s = round(r)
  g.rect(a - s, b - 1, 2 * s, 2)
    .rect(a - 1, b - s, 2, 2 * s)
    .fill(color)
  if (s > 4) g.rect(a - 2, b - 2, 4, 4).fill(0xffffff)
}

// Keep the menu's central column clear, including at portrait widths.
function meadow(g: Graphics, w: number, h: number, t: number) {
  for (let i = 0; i < 22; i++) {
    const phase = t + i * 11.3
    const x = round(w * ((i % 2 ? 0.88 : 0.12) + 0.094 * sin(phase * 0.54)))
    const y = round(h * (0.18 + 0.74 * ((i * 0.618) % 1)) + 15 * cos(phase))
    if (i < 2) {
      const wing = sin(phase * 18) > 0 ? 7 : 3
      for (const dir of [-1, 1]) {
        g.rect(x + dir * 2, y - 4, dir * wing, 6)
          .rect(x + dir * 2, y + 2, dir * 4, 3)
          .fill(0x694662)
        g.rect(x + dir * 2, y - 3, dir * (wing - 1), 4)
          .rect(x + dir * 2, y + 2, dir * 3, 2)
          .fill(i ? 0xffae65 : 0x9deefa)
        g.rect(x + dir * 2, y - 2, dir * 2, 2).fill(0xfffadc)
      }
      g.rect(x - 1, y - 2, 3, 6).fill(0x523e55)
    } else if (i % 3 === 0) {
      const dx = sin(phase * 3) > 0 ? 2 : -2
      g.rect(x, y, 7, 4)
        .rect(x + dx, y - 2, 6, 3)
        .fill(0x619441)
      g.rect(x + dx, y - 2, 5, 2).fill(0xc2e768)
    } else star(g, x, y, 4 * sin(phase * 2), 0xfff9ac)
  }
}

function impact(g: Graphics, cue: Cue, x: number, y: number, t: number) {
  const { kind, blocked, broken } = cue
  const mud = kind >= 0 && kind < 4
  const water = kind >= 4 && kind < 8
  const guard = blocked || (kind >= 8 && kind < 12)
  if (kind === 5 && t < 0.42) {
    const length = round(180 * Math.min(1, (0.42 - t) * 5))
    const start = x > 180 ? x - length : x
    g.rect(start, y - 6, length, 13)
      .fill(0x4fc2ea)
      .rect(start, y - 3, length, 4)
      .fill(0xe2ffff)
  }
  if (guard)
    g.circle(x, y, 36 + 32 * t).stroke({
      width: 5,
      color: 0xffef91,
      alpha: 1 - t,
    })
  for (let i = 0; i < (kind === 1 ? 44 : 26); i++) {
    const a = i * 2.4,
      d = 58 + ((i * 37) % 90)
    const px = round(x + cos(a) * d * t)
    const py = round(y + (sin(a) * 0.62 - 0.8) * d * t + 155 * t * t)
    const r = round((3 + (i % 6)) * (1 - t * t))
    if (!r) continue
    if (broken && i % 2 === 0) {
      g.rect(px, py, r, 2 * r)
        .fill(0x905037)
        .rect(px, py, 2, r)
        .fill(0xffcc87)
    } else if (guard || !(water || mud)) {
      star(
        g,
        px,
        y + sin(a) * d * t,
        r,
        guard || kind === 15 ? 0xffdf69 : colors[i % 5],
      )
    } else if (water && i % 3 === 0) {
      const by = y - d * t
      g.circle(px, by, r).stroke({ width: 2, color: 0xacffff })
      g.rect(px - r / 2, by - r / 2, 2, 2).fill(0xffffff)
    } else {
      g.rect(px - r, py - r / 2, 2 * r, r)
        .rect(px - r / 2, py - r, r, 2 * r)
        .fill(mud ? 0x783d27 : 0x42bceb)
      g.rect(px - r / 2, py - r / 2, r, r / 2).fill(mud ? 0xde9356 : 0xdfffff)
    }
  }
}

function weather(g: Graphics, event: number, w: number, h: number, t: number) {
  g.alpha = Math.min(1, t * 6, (1 - t) * 6)
  if (event === 1) {
    const y = h * (1.3 * t - 0.15)
    for (let x = 0; x < w; x += 12) {
      const crest = round(y + 13 * sin(x * 0.032 - t * 18) + 4 * sin(x * 0.09))
      g.rect(x, crest - 64, 12, 64).fill({ color: 0x884423, alpha: 0.46 })
      g.rect(x, crest, 12, 10)
        .fill(0xb56833)
        .rect(x, crest, 12, 3)
        .fill(0xffcb84)
    }
    return
  }
  if (event === 0 || event === 4)
    g.rect(0, 0, w, h).fill({ color: 0x10224a, alpha: 0.32 })
  if (event === 2) g.rect(0, 0, w, h).fill({ color: 0xffbd46, alpha: 0.18 })
  for (let i = 0; i < 90; i++) {
    const x = round(w * ((i * 0.618 + t * (event === 4 ? 2.5 : -0.24) + 1) % 1))
    const y = round(h * ((i * 0.391 + t * (event === 0 ? 2.6 : 0.88)) % 1))
    switch (event) {
      case 0:
        g.rect(x, y, 2, 7)
          .rect(x - 2, y + 7, 2, 7)
          .fill(0xb5eaff)
        break
      case 2:
        star(g, x, y, 6 * sin(i + t * 14), 0xffea84)
        break
      case 3:
        g.rect(x, y, 4, round(8 * sin(i + t * 19))).fill(colors[i % 5])
        break
      case 4:
        g.rect(x, y, 16 + (i % 25), 2).fill({ color: 0xffffff, alpha: 0.65 })
        break
      case 5:
        if (i % 4 === 0)
          g.rect(x, y, 10, 4)
            .rect(x + 8, y - 4, 5, 5)
            .rect(x - 3, y - 3, 4, 4)
            .fill(0xffda42)
    }
  }
}

function fireworks(g: Graphics, w: number, h: number, t: number) {
  weather(g, 3, w, h, t)
  for (let j = 0; j < 5; j++) {
    const p = (t * 2 + j * 0.4) % 1
    for (let i = 0; i < 24; i++) {
      const a = (i * PI) / 12
      star(
        g,
        w * (0.12 + j * 0.19) + cos(a) * 120 * p,
        h * (0.17 + (j % 2) * 0.22) + sin(a) * 120 * p + 55 * p * p,
        6 * (1 - p),
        colors[j],
      )
    }
  }
}

type Props = {
  home?: boolean
  cue?: Cue | null
  fast?: boolean
  reduced?: boolean
}

export function Effects({
  home = false,
  cue,
  fast = false,
  reduced = false,
}: Props) {
  const host = useRef<HTMLDivElement>(null)
  const play = useRef<((cue: Cue, fast: boolean) => void) | null>(null)
  const speed = useRef(fast)
  useEffect(() => {
    speed.current = fast
  }, [fast])

  useEffect(() => {
    if (reduced || !host.current) return
    const layer = host.current
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let disposed = false
    let cleanup: (() => void) | undefined
    let active: Cue | undefined
    let started = 0,
      rate = 1
    let start: (() => void) | undefined
    play.current = (next, quick) => {
      if (motion.matches) return
      active = next
      started = performance.now()
      rate = quick ? 4 : 1
      start?.()
    }
    async function setup() {
      const { Application, Graphics } = await import('pixi.js')
      if (disposed) return
      const app = new Application()
      await app.init({
        preference: 'canvas',
        resizeTo: window,
        backgroundAlpha: 0,
        autoStart: false,
        eventMode: 'none',
      })
      const destroy = () =>
        app.destroy({ removeView: true }, { children: true })
      if (disposed) return destroy()
      cleanup = destroy
      layer.append(app.canvas)
      const g = app.stage.addChild(new Graphics())
      app.ticker.maxFPS = 30
      app.ticker.add(() => {
        g.clear()
        g.alpha = 1
        const { width: w, height: h } = app.screen
        const now = performance.now()
        const ms = (now - started) * rate
        if (motion.matches) app.stop()
        else if (home) meadow(g, w, h, now / 1000)
        else if (active && ms < 800)
          impact(g, active, active.x ?? w / 2, active.y ?? h / 2, ms / 800)
        else if (active?.event !== undefined && ms < 3000)
          weather(g, active.event, w, h, (ms - 800) / 2200)
        else if (
          active?.victory &&
          ms < (active.event === undefined ? 800 : 3000) + 2200
        )
          fireworks(
            g,
            w,
            h,
            (ms - (active.event === undefined ? 800 : 3000)) / 2200,
          )
        else app.stop()
      })
      start = () => app.start()
      if ((home || active) && !motion.matches) start()
    }
    const onChange = () => {
      if (motion.matches) active = undefined
      else if (home) start?.()
    }
    motion.addEventListener('change', onChange)
    void setup().catch(() => {
      /* Decorative layer is optional when canvas is unavailable. */
    })
    return () => {
      disposed = true
      motion.removeEventListener('change', onChange)
      play.current = null
      cleanup?.()
    }
  }, [home, reduced])

  useEffect(() => {
    if (cue) play.current?.(cue, speed.current)
  }, [cue])
  return (
    <div
      aria-hidden="true"
      className={home ? 'farm-fx meadow-fx' : 'farm-fx'}
      ref={host}
    />
  )
}
