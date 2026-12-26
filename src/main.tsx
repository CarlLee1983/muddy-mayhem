import { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BookOpen,
  Layers,
  Play,
  Settings,
  RotateCcw,
  Plus,
  Minus,
  ChevronLeft,
  ArrowRight,
  Check,
} from 'lucide-react'
import { AudioSettings, setTrack, sfx } from './audio'
import { Meadow } from './components/Meadow'
import { Tutorial } from './components/Lessons'
import { Effects } from './components/Effects'
import { load, clearSave, registerOffline } from './storage'
import { book, Preview, Badges, rarity } from './components/Art'
import './cards.css'
import { createGame } from './game/engine'
import type { Seat, Level, Game } from './game/types'
import { Table } from './components/Table'
import { Art, Pig } from './components/Art'
import '@fontsource/noto-sans-tc/900.css'
import './style.css'

const colors = [
  '#e76879',
  '#388cd6',
  '#6ba43f',
  '#ac75d3',
  '#de8e21',
  '#1da698',
]
const names = ['粉粉', '花花', '奶油', '栗子', '桃桃', '豆豆']
const seat = (i: number, level: Level = 'human'): Seat => ({
  name: names[i],
  level,
  avatar: i,
  color: colors[i],
})
registerOffline()
function pref(key: string) {
  try {
    return localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}
function App() {
  const [resume, setResume] = useState<Awaited<ReturnType<typeof load>>>()
  const [restored, restore] = useState(false)
  const [reduced, reduce] = useState(() => pref('reduced'))
  const [muted, mute] = useState(() => pref('noEmotes'))
  const [offlineReady, ready] = useState(false)
  const [warning, warn] = useState('')
  const [confirm, ask] = useState(false)
  const [run, advance] = useState(0)
  useEffect(() => {
    if (import.meta.env.PROD && 'serviceWorker' in navigator)
      navigator.serviceWorker.ready.then(() => ready(true))
    load()
      .then(setResume)
      .catch(() => {
        setResume(null)
        warn('此瀏覽器無法讀取存檔')
      })
  }, [])

  const [screen, go] = useState('home'),
    [seats, set] = useState([seat(0), seat(1)]),
    [hidden, hide] = useState(true),
    [fast, speed] = useState(() => pref('fast')),
    [game, start] = useState<Game>()
  useEffect(() => {
    try {
      for (const [k, v] of Object.entries({ fast, reduced, noEmotes: muted }))
        localStorage.setItem(k, v ? '1' : '0')
    } catch {}
  }, [fast, reduced, muted])
  useEffect(() => {
    if (screen !== 'play') setTrack('home')
  }, [screen])
  function resumeGame() {
    if (!resume) return
    set(
      resume.game.players.map(({ name, color, avatar, level }) => ({
        name,
        color,
        avatar,
        level,
      })),
    )
    start(resume.game)
    hide(resume.hidden)
    restore(true)
    advance((n) => n + 1)
    setResume(null)
    go('play')
  }
  function leave() {
    clearSave().catch(() => warn('無法清除存檔'))
    setResume(null)
    go('setup')
  }
  function begin() {
    if (resume && !confirm) {
      ask(true)
      return
    }
    ask(false)
    setResume(null)
    restore(false)
    advance((n) => n + 1)
    sfx('shuffle')

    start(
      createGame(
        seats.map((s, i) => ({ ...s, name: s.name.trim() || names[i] })),
        Math.floor(Math.random() * 2 ** 32),
      ),
    )
    go('play')
  }
  const update = (i: number, p: Partial<Seat>) =>
    set(seats.map((s, j) => (j === i ? { ...s, ...p } : s)))
  const invalid =
    !seats.some((s) => s.level === 'human') ||
    new Set(seats.map((s, i) => s.name.trim() || names[i])).size !==
      seats.length
  if (screen === 'play' && game)
    return (
      <Table
        key={run}
        restored={restored}
        reduced={reduced}
        muted={muted}
        initial={game}
        hidden={hidden}
        fast={fast}
        restart={begin}
        leave={leave}
      />
    )
  const home = () => go('home')
  return (
    <main
      className={'scene' + (fast ? ' fast' : '') + (reduced ? ' reduced' : '')}
    >
      {warning && (
        <div role="alert" className="warn">
          {warning}
        </div>
      )}
      {confirm && (
        <div className="shade">
          <section className="panel dialog">
            <h2>要覆蓋上次的對局嗎？</h2>
            <p>新對局會取代上次的進度。</p>
            <button className="gold" onClick={begin}>
              建立新對局
            </button>
            <button onClick={() => ask(false)}>取消</button>
          </section>
        </div>
      )}
      {screen === 'home' ? (
        <>
          <Effects home reduced={reduced} fast={fast} />
          <button
            className="farm-friend"
            aria-label="逗逗粉粉"
            onClick={(e) => {
              sfx('pig')
              if (
                !reduced &&
                !matchMedia('(prefers-reduced-motion: reduce)').matches
              )
                e.currentTarget.querySelector('span')?.animate(
                  [
                    { opacity: 1, transform: 'translateY(0)' },
                    { opacity: 0, transform: 'translateY(-65px)' },
                  ],
                  750,
                )
            }}
          >
            <span>♥</span>
          </button>
          <button
            className="icon settings"
            aria-label="設定"
            onClick={() => go('settings')}
          >
            <Settings />
          </button>
          <Meadow reduced={reduced} />
          {offlineReady && (
            <span className="offline">
              <Check />
              可離線遊玩
            </span>
          )}
          <section className="menu">
            <h1>
              泥巴<span>大作戰</span>
            </h1>
            <div className="subtitle">MUDDY MAYHEM</div>
            <nav>
              {resume && (
                <button className="resume" onClick={resumeGame}>
                  <RotateCcw />
                  繼續遊戲
                </button>
              )}
              <button className="gold start" onClick={() => go('setup')}>
                <Play fill="currentColor" />
                開始遊戲
              </button>
              <div className="row">
                <button onClick={() => go('how')}>
                  <BookOpen />
                  遊戲教學
                </button>
                <button onClick={() => go('cards')}>
                  <Layers />
                  卡牌圖鑑
                </button>
              </div>
            </nav>
          </section>
        </>
      ) : (
        <section inert={confirm} className={'panel modal ' + screen}>
          <header>
            <button className="icon" aria-label="回主選單" onClick={home}>
              <ChevronLeft />
            </button>
            <h2>
              {
                {
                  setup: '建立對局',
                  how: '遊戲教學',
                  settings: '遊戲設定',
                  cards: '卡牌圖鑑',
                }[screen]
              }
            </h2>
            <i />
          </header>
          {screen === 'setup' && (
            <>
              <div className="row modes">
                {['同機多人', '單人遊玩', '混合對戰'].map((t, i) => (
                  <button
                    key={t}
                    className={
                      i ===
                      (seats.every((s) => s.level === 'human')
                        ? 0
                        : seats.filter((s) => s.level === 'human').length === 1
                          ? 1
                          : 2)
                        ? 'on'
                        : ''
                    }
                    onClick={() =>
                      set(
                        Array.from({ length: i === 2 ? 3 : 2 }, (_, j) =>
                          seat(
                            j,
                            (i === 1 && j === 1) || j === 2
                              ? 'normal'
                              : 'human',
                          ),
                        ),
                      )
                    }
                  >
                    {t}
                  </button>
                ))}
              </div>
              {seats.map((s, i) => (
                <div className="seat" key={i}>
                  <button
                    title="更換小豬"
                    onClick={() => update(i, { avatar: (s.avatar + 1) % 6 })}
                  >
                    <Pig avatar={s.avatar} />
                  </button>
                  <button
                    className="color"
                    title="更換代表色"
                    style={{ background: s.color }}
                    onClick={() =>
                      update(i, {
                        color: colors[(colors.indexOf(s.color) + 1) % 6],
                      })
                    }
                  />
                  <input
                    aria-label={'玩家' + (i + 1)}
                    value={s.name}
                    maxLength={10}
                    onChange={(e) => update(i, { name: e.target.value })}
                  />
                  <select
                    aria-label={'座位' + (i + 1)}
                    value={s.level}
                    onChange={(e) =>
                      update(i, { level: e.target.value as Level })
                    }
                  >
                    <option value="human">真人</option>
                    <option value="easy">電腦・簡單</option>
                    <option value="normal">電腦・普通</option>
                    <option value="hard">電腦・困難</option>
                  </select>
                  <button
                    className="icon"
                    disabled={seats.length <= 2}
                    aria-label="移除"
                    onClick={() => set(seats.filter((_, j) => i !== j))}
                  >
                    <Minus />
                  </button>
                </div>
              ))}
              {seats.length < 6 && (
                <button
                  className="add"
                  onClick={() =>
                    set([
                      ...seats,
                      seat(
                        names.findIndex(
                          (n) => !seats.some((s) => s.name === n),
                        ),
                      ),
                    ])
                  }
                >
                  <Plus />
                  加入玩家
                </button>
              )}
              <div className="row privacy">
                <span>手牌</span>
                {['隱藏', '公開'].map((v, i) => (
                  <button
                    className={hidden === !i ? 'on' : ''}
                    key={v}
                    onClick={() => hide(!i)}
                  >
                    {hidden === !i && <Check />}
                    {v}
                  </button>
                ))}
              </div>
              <p>
                {invalid
                  ? '至少一位真人，玩家名稱不可重複。'
                  : hidden
                    ? '輪流傳遞裝置，確認後才會翻開手牌。'
                    : '跳過交接，直接展示行動玩家的手牌。'}
              </p>
              <button
                className="gold wide"
                disabled={invalid || resume === undefined}
                onClick={begin}
              >
                開始對局
                <ArrowRight />
              </button>
            </>
          )}
          {screen === 'settings' && (
            <>
              <AudioSettings />
              <h3>動畫速度</h3>
              <div className="row">
                {['標準', '快速'].map((t, i) => (
                  <button
                    key={i}
                    className={!reduced && fast === !!i ? 'on' : ''}
                    onClick={() => {
                      speed(!!i)
                      reduce(false)
                    }}
                  >
                    {t}
                  </button>
                ))}
                <button
                  className={reduced ? 'on' : ''}
                  onClick={() => reduce(true)}
                >
                  減少動態
                </button>
              </div>
              <button aria-pressed={muted} onClick={() => mute(!muted)}>
                {muted ? '顯示對局表情' : '隱藏對局表情'}
              </button>
            </>
          )}
          {screen === 'how' && (
            <Tutorial home={home} start={() => go('setup')} />
          )}
          {screen === 'cards' && <CardBook />}
        </section>
      )}
    </main>
  )
}
function CardBook() {
  const [filter, select] = useState('全部')
  const [index, show] = useState<number | null>(null)
  const order = book
    .map((_, i) => i)
    .sort(
      (a, b) =>
        Number(![0, 5, 11].includes(a)) - Number(![0, 5, 11].includes(b)),
    )
  return (
    <>
      <div className="filters">
        {['全部', '泥巴', '清洗', '防禦', '搗蛋', '特殊', '事件'].map((t) => (
          <button
            className={t === filter ? 'on' : ''}
            key={t}
            onClick={() => select(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="catalog">
        {order.map((k) => {
          const c = book[k]
          if (filter !== '全部' && filter !== c.category) return null
          return (
            <button
              className="entry"
              data-rarity={rarity(k)}
              key={k}
              onClick={() => {
                show(k)
              }}
            >
              <Art kind={k} />
              <b>{c.name}</b>
              <Badges kind={k} />
              <p>{c.text}</p>
            </button>
          )
        })}
      </div>
      {index !== null && <Preview kind={index} close={() => show(null)} />}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
