// The build prepends the asset URLs and their combined content version.
const prefix = 'muddy-mayhem-'
const current = prefix + version

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(current)
      .then((cache) =>
        cache.addAll(
          assets.map((url) => new Request(url, { cache: 'reload' })),
        ),
      ),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith(prefix) && name !== current)
          await caches.delete(name)
      }
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  const path =
    url.pathname === new URL(self.registration.scope).pathname
      ? './index.html'
      : url.pathname
  event.respondWith(
    caches
      .open(current)
      .then(async (cache) => (await cache.match(path)) ?? fetch(request)),
  )
})
