import { useState } from 'react'
import { Trophy, Umbrella } from 'lucide-react'
import type { Game } from '../game/types'
import { Art, Pig, book } from './Art'
import './lessons.css'

// Guided snapshots of a miniature farm. No turns, saves or private hands.
const lessons = [
  {
    kind: 0,
    mud: [0, 1, 2],
    targets: [0],
    tip: '我是豬博士！泥巴值從 0 到 2，滿 2 就是泥巴之王。先讓左邊的小豬洗泥巴浴。',
  },
  {
    kind: 5,
    mud: [1, 1, 2],
    targets: [2],
    tip: '沾上泥巴了！對手已經有一隻泥巴之王，快用高壓水槍洗掉牠的泥巴。',
  },
  {
    kind: 9,
    mud: [1, 1, 0],
    targets: [0],
    tip: '對手變乾淨了！下一輪要下雨，幫左邊的小豬裝上雨傘。每隻只能裝一件防具。',
  },
  {
    kind: 18,
    mud: [1, 1, 0],
    targets: [],
    tip: '每三輪會翻開一張公共事件。雨傘只擋降雨，點一下「午後雷陣雨」，看看誰的泥巴留下來了。',
  },
  {
    kind: 2,
    mud: [1, 0, 0],
    targets: [0, 1],
    tip: '雨傘保住了左邊的泥巴！現在試試泥巴飛濺，點兩隻不同的自家小豬。',
  },
  {
    kind: 0,
    mud: [2, 1, 0],
    targets: [1],
    tip: '只差一點！讓自家小豬 2 也變成泥巴之王，自家小豬全滿就贏了。',
  },
]
const labels = ['自家小豬 1', '自家小豬 2', '對手小豬']

export function Tutorial({
  start,
  home,
}: {
  start: () => void
  home: () => void
}) {
  const [index, setIndex] = useState(0)
  const [selected, select] = useState(false)
  const [first, setFirst] = useState<number>()
  const lesson = lessons[index]
  const card = lesson && book[lesson.kind]
  function advance() {
    select(false)
    setFirst(undefined)
    setIndex(index + 1)
  }
  return (
    <>
      <div className="lesson-guide" aria-live="polite">
        {index === 0 ? (
          <img src="./art/doctor.png" alt="豬博士" />
        ) : (
          <span
            role="img"
            aria-label="豬博士"
            className="professor"
            style={{
              backgroundPosition: !lesson
                ? '100% 100%'
                : index === 1 || index === 3
                  ? '100% 0'
                  : index === 4
                    ? '0 0'
                    : '0 100%',
            }}
          />
        )}
        <div>
          <strong>
            {lesson ? `練習 ${index + 1} / ${lessons.length}` : '練習成功！'}
          </strong>
          <p>
            {lesson?.tip ??
              '兩隻小豬都是泥巴之王！正式對局每回合出一張牌，也可以花一回合換牌。第 15 輪結束時比泥巴總值，同分一起贏。'}
          </p>
        </div>
      </div>
      <div className="lesson-farm">
        {labels.map((label, i) => {
          const mud = lesson ? lesson.mud[i] : i === 2 ? 0 : 2
          return (
            <button
              key={label}
              aria-label={label}
              disabled={!selected || !lesson.targets.includes(i) || first === i}
              className={first === i ? 'gold' : ''}
              onClick={() =>
                lesson.targets.length === 2 && first === undefined
                  ? setFirst(i)
                  : advance()
              }
            >
              {label}
              <Pig
                avatar={i === 2 ? 1 : 0}
                mud={mud}
                motion={!lesson && i !== 2 ? 'win' : undefined}
              />
              {index >= 3 && i === 0 && <Umbrella aria-label="小豬雨傘" />}
              <b>{mud} / 2</b>
            </button>
          )
        })}
      </div>
      {lesson ? (
        <>
          <button
            className={'lesson-card ' + (selected ? 'on' : 'gold')}
            aria-label={card.name}
            onClick={() => {
              if (!lesson.targets.length) return advance()
              setFirst(undefined)
              select(!selected)
            }}
          >
            <Art kind={lesson.kind} />
            <span>
              {card.name}
              <small>{card.text}</small>
            </span>
          </button>
          <strong aria-live="polite">
            {selected
              ? first === undefined
                ? '點選亮起的小豬'
                : '再選一隻小豬'
              : lesson.targets.length
                ? '點選卡牌'
                : '體驗公共事件'}
          </strong>
          <button onClick={home}>跳過教學</button>
        </>
      ) : (
        <div className="row">
          <button onClick={() => setIndex(0)}>再練一次</button>
          <button className="gold" onClick={start}>
            開始遊戲
          </button>
        </div>
      )}
    </>
  )
}

const awards = [
  ['washed', '潔癖狂人'],
  ['blocked', '銅牆鐵壁'],
  ['attacked', '倒楣小豬'],
] as const

function Celebration() {
  return (
    <div className="celebration" aria-hidden="true">
      {Array.from({ length: 26 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 37) % 100) + '%',
            animationDelay: (i % 7) * 0.12 + 's',
          }}
        />
      ))}
    </div>
  )
}

export function Results({
  g,
  restart,
  leave,
}: {
  g: Game
  restart: () => void
  leave: () => void
}) {
  return (
    <div className="shade">
      <Celebration />
      <section className="panel dialog podium">
        <Trophy color="#914916" fill="#ffce39" />
        <h2>
          {g.winners.map((i) => g.players[i].name).join('、')}
          {g.winners.length > 1 ? ' 共同獲勝！' : ' 獲勝！'}
        </h2>
        <small>
          第 {g.round} 輪 · {g.log.slice(-2).join(' ／ ')}
        </small>
        <section aria-label="個人統計">
          {g.players.map(({ name, avatar, pigs, stats }, i) => {
            const winner = g.winners.includes(i)
            const total = pigs.reduce((sum, pig) => sum + pig.mud, 0)
            const titles: string[] = awards.flatMap(([key, title]) =>
              stats[key] > 0 &&
              g.players.every((p) => p.stats[key] <= stats[key])
                ? [title]
                : [],
            )
            if (winner) titles.unshift('泥巴大王')
            if (winner && stats.last) titles.push('逆轉豬王')
            return (
              <div key={i} className={'standing' + (winner ? ' champion' : '')}>
                <Pig
                  avatar={avatar}
                  mud={Math.min(...pigs.map((p) => p.mud))}
                  motion={winner ? 'win' : 'idle'}
                />
                <div>
                  <strong>{name}</strong>　泥巴總值 {total} / {pigs.length * 2}
                  <small>
                    出牌 {stats.played}　清洗 {stats.washed}　防禦{' '}
                    {stats.blocked}　遇襲 {stats.attacked}
                  </small>
                  {titles.map((title) => (
                    <span key={title}>{title}</span>
                  ))}
                </div>
              </div>
            )
          })}
        </section>
        <div className="row">
          <button className="gold" onClick={restart}>
            再玩一局
          </button>
          <button onClick={leave}>返回設定</button>
        </div>
      </section>
    </div>
  )
}
