import type { Game } from '../game/types'
import { restore, version } from './snapshot'

let pending = Promise.resolve()

function transaction<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>,
) {
  const operation = pending.then(
    () =>
      new Promise<T>((resolve, reject) => {
        const open = indexedDB.open('muddy-mayhem', 1)
        open.onupgradeneeded = () => open.result.createObjectStore('games')
        open.onerror = () => reject(open.error)
        open.onsuccess = () => {
          const db = open.result
          try {
            const tx = db.transaction('games', mode)
            const request = run(tx.objectStore('games'))
            tx.oncomplete = () => resolve(request.result)
            tx.onabort = () => reject(tx.error)
          } catch (error) {
            reject(error)
          } finally {
            db.close()
          }
        }
      }),
  )
  // Surface the failure to its caller, but let a later save or clear retry.
  pending = operation.then(
    () => {},
    () => {},
  )
  return operation
}

export async function load() {
  return restore(await transaction('readonly', (store) => store.get('current')))
}

export async function save(game: Game, hidden: boolean) {
  if (game.phase === 'over') return clearSave()
  await transaction('readwrite', (store) =>
    store.put({ version, game, hidden }, 'current'),
  )
}

export async function clearSave() {
  await transaction('readwrite', (store) => store.delete('current'))
}

export function registerOffline() {
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker
      .register('./sw.js')
      .catch((error) => console.warn('離線快取註冊失敗', error))
  }
}
