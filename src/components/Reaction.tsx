import { useState, useEffect } from 'react'
import { Smile } from 'lucide-react'
import { Pig } from './Pig'
const reactions = [
  ['大笑', 'jump'],
  ['生氣', 'angry'],
  ['哭泣', 'shake'],
  ['得意', 'defend'],
  ['求饒', 'shock'],
  ['慶祝', 'win'],
  ['豬豬出沒', 'roll'],
  ['愛心', 'look'],
]
export function Reaction({ avatar }: { avatar: number }) {
  const [open, set] = useState(false),
    [active, send] = useState(-1)
  useEffect(() => {
    if (active >= 0) {
      const timer = setTimeout(() => send(-1), 2200)
      return () => clearTimeout(timer)
    }
  }, [active])
  return (
    <div className="reactor">
      <button
        aria-label="表情"
        className="icon"
        disabled={active >= 0}
        aria-expanded={open}
        onClick={() => set(!open)}
      >
        <Smile />
      </button>
      {open && (
        <div className="panel emotes">
          {reactions.map(([name, motion], index) => (
            <button
              key={name}
              onClick={() => {
                set(false)
                send(index)
              }}
            >
              <Pig avatar={avatar} motion={motion} />
              {name}
            </button>
          ))}
        </div>
      )}
      {active >= 0 && (
        <div role="status" className="panel reaction">
          <Pig avatar={avatar} motion={reactions[active][1]} />
          {reactions[active][0]}
        </div>
      )}
    </div>
  )
}
