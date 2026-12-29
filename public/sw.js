/* StackFit offline shell — cache-first for app shell, network-first for pages */
const CACHE = 'stackfit-v1'
const SHELL = ['/', '/manifest.webmanifest', '/icon-192.png', '/icon-512.png']

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()))
})
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()))
})
self.addEventListener('fetch', e => {
  const { request } = e
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return // videos/images: let network handle
  if (request.mode === 'navigate') {
    e.respondWith(fetch(request).then(res => {
      const copy = res.clone()
      caches.open(CACHE).then(c => c.put('/', copy))
      return res
    }).catch(() => caches.match('/')))
    return
  }
  e.respondWith(caches.match(request).then(hit => hit || fetch(request).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(request, copy)) }
    return res
  })))
})
