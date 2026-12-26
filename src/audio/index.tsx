import { useState } from 'react'
import { Music, Volume2, VolumeX } from 'lucide-react'
import './audio.css'

type Track = 'home' | 'game' | 'festival' | 'win'
type Effect =
  | 'click'
  | 'draw'
  | 'shuffle'
  | 'pig'
  | 'mud'
  | 'water'
  | 'break'
  | 'event'
  | 'shield'
type Level = { volume: number; muted: boolean }
type Channel = 'music' | 'effects'
const storageKey = 'muddy-mayhem.audio.v1'

function readSettings() {
  const settings = {
    music: { volume: 42, muted: false },
    effects: { volume: 65, muted: false },
  }
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}')
    for (const key of ['music', 'effects'] as const) {
      const level = saved?.[key]
      if (
        Number.isInteger(level?.volume) &&
        level.volume >= 0 &&
        level.volume <= 100 &&
        typeof level.muted === 'boolean'
      )
        settings[key] = level
    }
  } catch {
    /* Storage may be unavailable in private browsing. */
  }
  return settings
}

let settings = readSettings()
let track: Track = 'home'
let player: ReturnType<typeof createPlayer> | undefined

function createPlayer() {
  const context = new AudioContext()
  const music = context.createGain()
  const effects = context.createGain()
  music.connect(context.destination)
  effects.connect(context.destination)
  const clips = new Map<Effect, Promise<AudioBuffer>>()
  let song: AudioBufferSourceNode | undefined
  let request = 0

  function applyLevels(initial = false) {
    for (const channel of ['music', 'effects'] as const) {
      const level = settings[channel]
      const bus = channel === 'music' ? music : effects
      const gain = level.muted ? 0 : level.volume / 100
      if (initial) bus.gain.value = gain
      else bus.gain.setTargetAtTime(gain, context.currentTime, 0.008)
    }
  }

  async function load(name: Track | Effect) {
    const response = await fetch(`./audio/${name}.mp3`)
    return context.decodeAudioData(await response.arrayBuffer())
  }

  async function playTrack(name: Track) {
    // An earlier decode can finish after the next screen has opened.
    const id = ++request
    song?.stop()
    song = undefined
    try {
      const buffer = await load(name)
      if (id !== request) return
      song = context.createBufferSource()
      song.buffer = buffer
      song.loop = name !== 'win'
      song.connect(music)
      song.start()
    } catch {
      /* An unavailable clip should never interrupt play. */
    }
  }

  async function playEffect(name: Effect) {
    if (settings.effects.muted || !settings.effects.volume || document.hidden)
      return
    try {
      const clip = clips.get(name) ?? load(name)
      clips.set(name, clip)
      const buffer = await clip
      if (document.hidden) return
      const source = context.createBufferSource()
      source.buffer = buffer
      source.connect(effects)
      source.start()
    } catch {
      clips.delete(name)
    }
  }

  applyLevels(true)
  void playTrack(track)
  return { context, applyLevels, playTrack, playEffect }
}

function unlock() {
  if (document.hidden || !window.AudioContext) return
  player ??= createPlayer()
  if (player.context.state !== 'running') void player.context.resume()
}

if (typeof document !== 'undefined') {
  document.addEventListener('keydown', unlock)
  document.addEventListener('pointerup', unlock)
  document.addEventListener(
    'click',
    (event) => {
      unlock()
      if (
        event.target instanceof Element &&
        event.target.closest('button:enabled')
      )
        sfx('click')
    },
    true,
  )
  document.addEventListener('visibilitychange', () => {
    if (!player) return
    if (document.hidden) void player.context.suspend()
    else void player.context.resume()
  })
}

export function setTrack(next: Track) {
  if (next === track) return
  track = next
  void player?.playTrack(next)
}

export function sfx(name: Effect) {
  void player?.playEffect(name)
}

export function AudioSettings() {
  const [levels, setLevels] = useState(settings)

  function change(channel: Channel, level: Level) {
    settings = { ...settings, [channel]: level }
    setLevels(settings)
    player?.applyLevels()
    try {
      localStorage.setItem(storageKey, JSON.stringify(settings))
    } catch {
      /* Keep the in-memory selection when storage is disabled. */
    }
  }

  return (
    <div className="audio-settings">
      {(['music', 'effects'] as const).map((channel) => {
        const label = channel === 'music' ? '音樂' : '音效'
        const level = levels[channel]
        const Icon = level.muted
          ? VolumeX
          : channel === 'music'
            ? Music
            : Volume2
        return (
          <div key={channel}>
            <button
              type="button"
              aria-label={label + '靜音'}
              aria-pressed={level.muted}
              onClick={() => change(channel, { ...level, muted: !level.muted })}
            >
              <Icon aria-hidden="true" />
              {label}
            </button>
            <input
              type="range"
              min="0"
              max="100"
              aria-label={label + '音量'}
              value={level.volume}
              onChange={(event) =>
                change(channel, {
                  volume: event.target.valueAsNumber,
                  muted: false,
                })
              }
            />
            <span>{level.volume}%</span>
          </div>
        )
      })}
    </div>
  )
}
