import { useLayoutEffect, useRef } from 'react'
import { clips } from '../actors/poses'
import { drawPig } from '../actors/drawPig'
import './pig.css'

export function Pig({
  avatar,
  mud = 0,
  motion = 'idle',
}: {
  avatar: number
  mud?: number
  motion?: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const sprite = ref.current!
    const ctx = sprite.getContext('2d')
    if (!ctx) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const clip = clips[motion] ?? clips.idle
    let timer: number
    function run() {
      window.clearTimeout(timer)
      const still = reduced.matches || sprite.closest('.reduced')
      const fast = sprite.closest('.fast')
      // At fast table speed a cue lasts just 140 ms. Start at the reaction.
      const instant =
        fast &&
        sprite.closest('.target') &&
        ['jump', 'shock', 'defend', 'roll', 'shake'].includes(motion)
      let index = still || instant ? Math.floor(clip.length / 2) : 0
      function paint() {
        const [ms, pose] = clip[index]
        drawPig(ctx!, avatar, mud, still && motion === 'idle' ? {} : pose)
        if (still) return
        const jitter = motion === 'idle' && !index ? Math.random() * 750 : 0
        index = (index + 1) % clip.length
        timer = window.setTimeout(paint, (ms + jitter) * (fast ? 0.6 : 1))
      }
      paint()
    }
    run()
    reduced.addEventListener('change', run)
    return () => {
      reduced.removeEventListener('change', run)
      window.clearTimeout(timer)
    }
  }, [avatar, mud, motion])
  return (
    <span
      className="pig"
      data-motion={motion}
      data-mud={mud}
      aria-hidden="true"
    >
      <canvas ref={ref} width={64} height={64} />
    </span>
  )
}
