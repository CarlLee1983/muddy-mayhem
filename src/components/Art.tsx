import { useEffect, useRef } from 'react'
import {
  X,
  Droplets,
  Shield,
  Wind,
  Sparkles,
  CloudSun,
  PiggyBank,
} from 'lucide-react'
import { cards, events } from '../cards'
export { Pig } from './Pig'
export const book = [
  ...cards,
  ...events.map((e) => ({ ...e, category: '事件', count: 1 })),
]
const singles: Record<number, string> = { 0: 'mud', 5: 'water', 11: 'shield' }
const sheets = [
  [1, 2, 3, 4, 6, 7, 8, 9, 10],
  [12, 13, 14, 15, 16, 17, 18, 19, 20],
  [21, 22, 23, 24],
]
export function Art({ kind }: { kind: number }) {
  const sheet = sheets.findIndex((kinds) => kinds.includes(kind))
  const n = sheet === 2 ? 2 : 3,
    cell = sheets[sheet]?.indexOf(kind) ?? 0
  return (
    <div className="art">
      {sheet < 0 ? (
        <img src={'./art/' + singles[kind] + '.png'} alt="" draggable={false} />
      ) : (
        <span className="atlas">
          <img
            src={'./art/sheet' + sheet + '.png'}
            draggable={false}
            alt=""
            style={{
              width: n * 100 + '%',
              height: n * 100 + '%',
              left: -(cell % n) * 100 + '%',
              top: -Math.floor(cell / n) * 100 + '%',
            }}
          />
        </span>
      )}
    </div>
  )
}
export const rarity = (k: number) =>
  k >= 18
    ? '事件'
    : cards[k].count === 1
      ? '傳說'
      : cards[k].count <= 2
        ? '史詩'
        : cards[k].count <= 5
          ? '稀有'
          : '普通'
export function Badges({ kind }: { kind: number }) {
  const c = book[kind]
  const Icon = {
    泥巴: PiggyBank,
    清洗: Droplets,
    防禦: Shield,
    搗蛋: Wind,
    特殊: Sparkles,
    事件: CloudSun,
  }[c.category]!
  const stars = ['普通', '稀有', '史詩', '傳說'].indexOf(rarity(kind)) + 1
  return (
    <small className="badges">
      <Icon />
      {c.category}
      <span aria-label={rarity(kind)}>{'★'.repeat(stars)}</span>
    </small>
  )
}
export function Preview({ kind, close }: { kind: number; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  const card = book[kind]
  return (
    <dialog
      className="panel preview"
      data-rarity={rarity(kind)}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <header>
        <h2>{card.name}</h2>
        <button className="icon" aria-label="關閉" onClick={close}>
          <X />
        </button>
      </header>
      <Art kind={kind} />
      <b>
        {card.category} · {rarity(kind)} · {card.count} 張
      </b>
      <p>{card.text}</p>
    </dialog>
  )
}
