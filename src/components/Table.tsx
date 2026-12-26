import { useState, useEffect, useRef } from 'react'
import {
  Pause,
  LockKeyhole,
  RotateCcw,
  Search,
  CloudCheck,
  CloudOff,
  History,
  ArrowRight,
} from 'lucide-react'
import { step } from '../game/engine'
import type { Action, Game, Target, Card, Player } from '../game/types'
import { choose } from '../ai'
import { options } from '../game/effects'
import { cards, events } from '../cards'
import { Art, Pig, Badges, Preview, rarity } from './Art'
import { Results } from './Lessons'
import { Effects, type Cue } from './Effects'
import { Reaction } from './Reaction'
import { save } from '../storage'
import { setTrack, sfx } from '../audio'
import './table.css'

const score = (p: Player) => p.pigs.reduce((a, b) => a + b.mud, 0)
const same = (a: Target | undefined, b: Target) => a?.p === b.p && a.i === b.i
const match = (list: Target[], prefix: Target[]) =>
  prefix.every((t, i) => same(list[i], t))
export function Table({
  initial,
  restored,
  reduced,
  muted,
  hidden,
  fast,
  restart,
  leave,
}: {
  initial: Game
  restored: boolean
  reduced: boolean
  muted: boolean
  hidden: boolean
  fast: boolean
  restart: () => void
  leave: () => void
}) {
  const [g, set] = useState(initial)
  const [persisted, persist] = useState<Game | null>()
  const [preview, inspect] = useState<number | null>(null)
  const long = useRef<number | undefined>(undefined)
  const requireGate = useRef(restored)
  const [cue, signal] = useState<Cue & { moves: Record<string, string> }>()
  const [sleepy, sleep] = useState(false)
  const [locked, lock] = useState(hidden || restored),
    [modal, open] = useState(''),
    [busy, wait] = useState(false)
  const [selected, select] = useState<number[]>([]),
    [targets, aim] = useState<Target[]>([]),
    [swap, change] = useState(false)
  const [focus, zoom] = useState(-1)
  const drag = useRef<{
    x: number
    y: number
    id: number
    moved: boolean
  } | null>(null)
  const me = g.players[g.active],
    bot = me.level !== 'human',
    over = g.phase === 'over',
    discard = g.phase === 'discard',
    multi = swap || discard
  const canAct = !locked && !busy && !bot && !over && !modal && focus < 0
  const card = multi ? undefined : me.hand.find((c) => selected[0] === c.id)
  const choices = card ? options(g, card) : []
  const valid = choices.filter((list) => match(list, targets))
  const ready = multi
    ? discard
      ? selected.length === g.discardCount
      : !!selected.length || !me.hand.length
    : valid.some((list) => list.length === targets.length)
  useEffect(() => {
    let live = true
    save(g, hidden).then(
      () => {
        if (live) persist(g)
      },
      () => {
        if (live) persist(null)
      },
    )
    return () => {
      live = false
    }
  }, [g, hidden])
  useEffect(
    () => setTrack(over ? 'win' : g.round >= 10 ? 'festival' : 'game'),
    [over, g.round >= 10],
  )
  useEffect(() => {
    if (!canAct) return
    const timeout = setTimeout(() => sleep(true), 20000)
    return () => {
      clearTimeout(timeout)
      sleep(false)
    }
  }, [g, canAct, selected, targets])
  useEffect(() => () => clearTimeout(long.current), [])
  function clear() {
    clearTimeout(long.current)
    select([])
    aim([])
    change(false)
    drag.current = null
  }
  function act(a: Action) {
    const next = step(g, a)
    const kind =
      a.type === 'play' ? me.hand.find((c) => c.id === a.id)!.kind : -1
    const event =
      g.preview !== null && g.events[0] !== next.events[0]
        ? g.preview
        : undefined
    const moves: Record<string, string> = {}
    let broken = false,
      blocked = false
    for (const [p, player] of next.players.entries()) {
      const prev = g.players[p]
      if (player.stats.blocked > prev.stats.blocked) blocked = true
      player.pigs.forEach((pig, i) => {
        const old = prev.pigs[i]
        const key = p + ',' + i
        if (old.gear && !pig.gear) broken = true
        if (player.hits >= 2 && prev.hits < 2) moves[key] = 'angry'
        else if (pig.mud < old.mud) moves[key] = 'shake'
        else if (pig.mud > old.mud) moves[key] = kind === 1 ? 'roll' : 'jump'
        else if (old.hp > pig.hp || pig.gear !== old.gear) moves[key] = 'defend'
        else if (a.type === 'play' && a.targets.some((t) => same(t, { p, i })))
          moves[key] = 'shock'
      })
    }
    signal({
      kind,
      event,
      moves,
      broken,
      blocked,
      victory: next.phase === 'over',
    })
    sfx(
      broken
        ? 'break'
        : blocked || (kind >= 8 && kind <= 11)
          ? 'shield'
          : kind < 0
            ? 'shuffle'
            : kind <= 3
              ? 'mud'
              : kind <= 7
                ? 'water'
                : 'draw',
    )
    clear()
    set(next)
    const continuing =
      next.active === g.active &&
      ((g.phase === 'discard' && g.discardAtStart) ||
        (next.phase === 'discard' && !next.discardAtStart))
    lock(
      (hidden || requireGate.current) &&
        !continuing &&
        next.players[next.active].level === 'human',
    )
    wait(!continuing && !next.winners.length)
  }
  useEffect(() => {
    if (!cue || cue.event === undefined) return
    const timer = setTimeout(() => sfx('event'), fast || reduced ? 130 : 800)
    return () => clearTimeout(timer)
  }, [cue])
  useEffect(() => {
    if (modal || over || focus >= 0 || preview !== null) return
    if (busy || bot) {
      const timer = setTimeout(
        () => (busy ? wait(false) : act(choose(g))),
        fast || reduced
          ? busy && cue?.event !== undefined
            ? 580
            : 140
          : busy
            ? cue?.event !== undefined
              ? 3000
              : 850
            : 650,
      )
      return () => clearTimeout(timer)
    }
  }, [g, busy, modal, focus, preview])
  function pick(id: number) {
    sfx('draw')
    aim([])
    if (!multi) select([id])
    else
      select(
        selected.includes(id)
          ? selected.filter((k) => k !== id)
          : [...selected, id],
      )
  }
  function target(t: Target, dropped = false) {
    if (!card) return
    const next = [...targets, t]
    if (!choices.some((list) => match(list, next))) {
      if (dropped) {
        select([])
        aim([])
      }
      return
    }
    if (dropped && next.length === 1 && choices.every((l) => l.length === 1))
      act({ type: 'play', id: card.id, targets: next })
    else aim(next)
  }
  function farm(p: number) {
    const player = g.players[p]
    return (
      <section
        className={'farm panel ' + (p === g.active ? 'own' : '')}
        key={p}
      >
        <button className="farmTitle" onClick={() => zoom(p)}>
          <i style={{ background: player.color }} />
          {player.name} {player.hits >= 2 ? '💢' : ''}
          <strong>
            {score(player)} / {player.pigs.length * 2}
          </strong>
        </button>
        <div className="pigs">
          {player.pigs.map((pig, i) => {
            const t = { p, i },
              active = canAct && valid.some((a) => same(a[targets.length], t))
            return (
              <button
                key={i}
                data-pig={p + ',' + i}
                aria-label={
                  player.name + ' 小豬 ' + (i + 1) + ' 泥巴 ' + pig.mud
                }
                className={
                  'target ' +
                  (active ? 'legal ' : '') +
                  (targets.some((a) => same(a, t)) ? 'aimed' : '')
                }
                onClick={() => (active ? target(t) : !card && zoom(p))}
              >
                <Pig
                  avatar={player.avatar}
                  mud={pig.mud}
                  motion={
                    busy
                      ? cue?.moves[p + ',' + i]
                      : sleepy
                        ? 'sleep'
                        : active
                          ? 'look'
                          : player.hits >= 2
                            ? 'angry'
                            : 'idle'
                  }
                />
                <span className="meter">{['○○', '●○', '●●'][pig.mud]}</span>
                {pig.gear && (
                  <small>
                    {cards[pig.gear.kind].name}
                    {pig.hp === 2 ? ' ×2' : ''}
                  </small>
                )}
              </button>
            )
          })}
        </div>
      </section>
    )
  }
  function handCard(c: Card) {
    const data = cards[c.kind]
    return (
      <button
        key={c.id}
        className={'card ' + (selected.includes(c.id) ? 'picked' : '')}
        data-category={data.category}
        data-rarity={rarity(c.kind)}
        onClick={(e) => {
          if (!e.detail || !drag.current?.moved) pick(c.id)
          drag.current = null
        }}
        onPointerDown={(e) => {
          if (multi) return
          clearTimeout(long.current)
          long.current = window.setTimeout(() => {
            drag.current = null
            inspect(c.kind)
          }, 550)
          drag.current = { id: c.id, x: e.clientX, y: e.clientY, moved: false }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (
            d &&
            !d.moved &&
            Math.hypot(e.clientX - d.x, e.clientY - d.y) > 9
          ) {
            clearTimeout(long.current)
            d.moved = true
            pick(c.id)
          }
        }}
        onPointerCancel={() => {
          drag.current = null
          clear()
        }}
        onPointerUp={(e) => {
          clearTimeout(long.current)
          if (!drag.current?.moved) return
          const hit = document
            .elementFromPoint(e.clientX, e.clientY)
            ?.closest<HTMLElement>('[data-pig]')?.dataset.pig
          if (hit) {
            const [p, i] = hit.split(',').map(Number)
            target({ p, i }, true)
          } else {
            select([])
            aim([])
          }
        }}
      >
        <b>{data.name}</b>
        <Art kind={c.kind} />
        <Badges kind={c.kind} />
      </button>
    )
  }
  const label = discard
    ? '棄掉 ' + g.discardCount + ' 張手牌'
    : swap
      ? '選擇要換掉的牌'
      : card
        ? cards[card.kind].text
        : !me.hand.length
          ? '手牌已空，請換牌補回四張'
          : '選一張手牌或換牌'
  return (
    <main
      className={
        'scene game' + (fast ? ' fast' : '') + (reduced ? ' reduced' : '')
      }
    >
      <Effects cue={cue} reduced={reduced} fast={fast} />
      {preview !== null && (
        <Preview kind={preview} close={() => inspect(null)} />
      )}
      <div className="bar panel">
        <b>第 {g.round} 輪</b>
        {persisted === g ? (
          <CloudCheck data-testid="saved" aria-label="已儲存" size={18}>
            <title>已儲存</title>
          </CloudCheck>
        ) : persisted === null ? (
          <CloudOff aria-label="儲存失敗" size={18} />
        ) : null}
        {persisted === null && <small>無法存檔</small>}
        <span>
          {g.sun ? '烈日當空 ' : ''}
          {g.reversed ? '逆向 ' : ''}
          {g.round >= 10 ? '泥巴狂歡節 ' : ''}
          {g.preview !== null
            ? '輪末預告・' + events[g.preview].name
            : '牌庫 ' + g.deck.length + ' 張'}
        </span>
        {!muted && canAct && <Reaction avatar={me.avatar} />}
        <button
          aria-label="對局紀錄"
          className="icon"
          onClick={() => open('log')}
        >
          <History />
        </button>
        <button
          aria-label="暫停"
          className="icon"
          onClick={() => open('pause')}
        >
          <Pause />
        </button>
      </div>
      <div className="others">
        {g.order.filter((p) => p !== g.active).map(farm)}
      </div>
      <div className="table-center">
        <div className="stack" aria-label={'牌庫剩餘 ' + g.deck.length + ' 張'}>
          <Art kind={24} />
          <b>{g.deck.length}</b>
        </div>
        <div className="feed" aria-live="polite">
          {g.log.at(-1) || '全體小豬泥巴值達到 2 即可獲勝'}
        </div>
        <button
          className="stack"
          aria-label="查看上一張牌"
          disabled={!cue || cue.kind < 0}
          onClick={() => cue && inspect(cue.kind)}
        >
          <Art kind={cue && cue.kind >= 0 ? cue.kind : 24} />
          <b>{g.discard.length}</b>
        </button>
      </div>
      {busy && cue && cue.kind >= 0 && (
        <div className="played panel">
          <Art kind={cue.kind} />
          {cards[cue.kind].name}
        </div>
      )}
      {busy && cue?.event !== undefined && (
        <div className="played event panel">
          <Art kind={18 + cue.event} />
          {events[cue.event].name}
          <small>{events[cue.event].text}</small>
        </div>
      )}
      {farm(g.active)}
      {canAct && (
        <section className="tray panel">
          <div className="prompt">
            {card && (
              <>
                <button
                  className="inspect"
                  aria-label="放大卡牌"
                  onClick={() => inspect(card.kind)}
                >
                  <Search />
                </button>
                <b>{cards[card.kind].name} · </b>
              </>
            )}
            {label}
            {card && !choices.length
              ? '（目前無法使用）'
              : card && !ready
                ? '，請選亮起的目標'
                : ''}
          </div>
          <div data-testid="hand" className="hand">
            {me.hand.map(handCard)}
          </div>
          <div className="row commands">
            {!swap && !discard && (
              <button
                onClick={() => {
                  clear()
                  change(true)
                }}
              >
                <RotateCcw />
                換牌
              </button>
            )}
            {(selected.length > 0 || swap) && (
              <button onClick={clear}>取消</button>
            )}
            <button
              className="gold"
              disabled={!ready}
              onClick={() =>
                multi
                  ? act({ type: discard ? 'discard' : 'swap', ids: selected })
                  : card && act({ type: 'play', id: card.id, targets })
              }
            >
              {discard ? '確認棄牌' : swap ? '確認換牌' : '確認出牌'}
            </button>
          </div>
        </section>
      )}
      {!canAct && !over && (
        <div className="status">
          {busy
            ? g.log.slice(-2).join(' ／ ')
            : bot
              ? me.name + ' 思考中…'
              : ''}
        </div>
      )}
      {!modal && focus < 0 && !over && !bot && locked && !busy && (
        <div className="shade">
          <section className="panel dialog">
            <LockKeyhole />
            <h2>輪到{me.name}了！</h2>
            <Pig avatar={me.avatar} />
            <p>請把裝置交給 {me.name}</p>
            <button
              className="gold wide"
              onClick={() => {
                requireGate.current = false
                lock(false)
              }}
            >
              查看手牌
              <ArrowRight />
            </button>
            <button onClick={() => open('pause')}>暫停遊戲</button>
          </section>
        </div>
      )}
      {focus >= 0 && (
        <div className="shade">
          <section className="panel dialog">
            {farm(focus)}
            <p>每隻小豬兩點泥巴就滿了</p>
            <button onClick={() => zoom(-1)}>返回</button>
          </section>
        </div>
      )}
      {modal && (
        <div className="shade">
          <section className="panel dialog">
            <h2>
              {modal === 'log'
                ? '對局紀錄'
                : modal === 'pause'
                  ? '遊戲暫停'
                  : modal === 'restart'
                    ? '確定重新開始？'
                    : '確定結束對局？'}
            </h2>
            {modal === 'log' ? (
              <div className="logs">
                {g.log
                  .slice()
                  .reverse()
                  .map((t, i) => (
                    <p key={i}>{t}</p>
                  ))}
                {!g.log.length && '尚未出牌'}
              </div>
            ) : modal === 'pause' ? (
              <>
                <button onClick={() => open('restart')}>重新開始</button>
                <button onClick={() => open('leave')}>結束對局</button>
              </>
            ) : (
              <button onClick={modal === 'restart' ? restart : leave}>
                確定
              </button>
            )}
            <button
              className="gold"
              onClick={() => {
                if (hidden && !bot) lock(true)
                open('')
              }}
            >
              繼續對局
            </button>
          </section>
        </div>
      )}
      {over && <Results g={g} restart={restart} leave={leave} />}
    </main>
  )
}
