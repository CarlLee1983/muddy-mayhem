import { useEffect, useState } from 'react'
import { Pig } from './Pig'
import { sfx } from '../audio'
import './meadow.css'

const sequence = ['walk', 'look', 'roll', 'walk', 'sleep', 'idle']
export function Meadow({ reduced }: { reduced: boolean }) {
  const [stage, next] = useState(0)
  const [excited, jump] = useState(false)
  useEffect(() => {
    if (reduced) return
    const timer = setTimeout(
      () => {
        if (excited) jump(false)
        else next((stage + 1) % sequence.length)
      },
      excited ? 700 : [4900, 1600, 880, 4900, 3000, 1650][stage],
    )
    return () => clearTimeout(timer)
  }, [reduced, stage, excited])
  return (
    <div className="meadow">
      <button
        className={
          'little-pig ' +
          (stage < 3 ? 'go-left' : 'go-right') +
          (excited ? ' happy' : '')
        }
        aria-label="逗逗花花"
        onClick={() => {
          sfx('pig')
          if (!reduced) jump(true)
        }}
      >
        <Pig avatar={1} motion={excited ? 'jump' : sequence[stage]} />
      </button>
    </div>
  )
}
