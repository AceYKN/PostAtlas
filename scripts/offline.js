// Build placeholders are replaced by scripts/static.mjs.
const prefix = 'postatlas:' + self.registration.scope + ':'
const cacheKey = prefix + String(/* VERSION */)
const assets = Array.from(/* FILES */)
self.addEventListener('install', (e) => e.waitUntil(caches.open(cacheKey).then((c) => c.addAll(assets))))
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith(prefix) && k !== cacheKey) await caches.delete(k)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return
  const url = new URL(e.request.url)
  url.search = ''
  if (!assets.includes('./' + url.href.slice(self.registration.scope.length))) return
  e.respondWith(
    (async () => {
      const c = await caches.open(cacheKey)
      if (e.request.mode === 'navigate') {
        try {
          const response = await fetch(e.request)
          if (response.ok) return response
        } catch {
          /* use the installed shell */
        }
      }
      return (await c.match(url.href)) || fetch(e.request)
    })(),
  )
})
