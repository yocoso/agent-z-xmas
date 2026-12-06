import { createHash } from 'node:crypto'
import { readFile, readdir, writeFile } from 'node:fs/promises'

const files = (await readdir('dist', { recursive: true, withFileTypes: true }))
  .filter(entry => entry.isFile() && entry.name !== 'sw.js')
  .map(entry => entry.parentPath.slice(5) + (entry.parentPath === 'dist' ? '' : '/') + entry.name)
  .sort()
const hash = createHash('sha256')
for (const file of files) hash.update(file).update(await readFile('dist/' + file))
const version = hash.digest('hex').slice(0, 16)

await writeFile('dist/sw.js', `
const files = ${JSON.stringify(files)}
const scope = self.registration.scope
const urls = files.map(file => new URL(file, scope).href)
const prefix = 'agent-z:' + scope + ':'
const name = prefix + '${version}'

async function download() {
  const cache = await caches.open(name)
  await cache.addAll(urls.map(url => new Request(url, { cache: 'reload' })))
}

self.addEventListener('install', event => {
  event.waitUntil(download().then(() => self.skipWaiting()))
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== name) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})

self.addEventListener('message', event => {
  if (event.data !== 'CHECK_OFFLINE' || !event.ports[0]) return
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(name)
      const ready = async () => (await Promise.all(urls.map(url => cache.match(url)))).every(Boolean)
      if (!(await ready())) await download()
      event.ports[0].postMessage(await ready())
    } catch {
      event.ports[0].postMessage(false)
    }
  })())
})

async function mediaRange(request, response) {
  const range = /^bytes=(\\d*)-(\\d*)$/.exec(request.headers.get('Range') ?? '')
  if (!range) return response
  const body = await response.arrayBuffer()
  const size = body.byteLength
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]))
  const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1
  if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } })
  return new Response(body.slice(start, end + 1), { status: 206, headers: {
    'Content-Type': response.headers.get('Content-Type') || 'audio/wav',
    'Content-Range': 'bytes ' + start + '-' + end + '/' + size,
    'Content-Length': String(end - start + 1),
    'Accept-Ranges': 'bytes'
  } })
}

self.addEventListener('fetch', event => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || !url.href.startsWith(scope)) return
  const shell = request.mode === 'navigate' && (url.pathname === new URL(scope).pathname ||
    url.pathname === new URL('index.html', scope).pathname)
  if (!shell && !urls.includes(url.href)) return
  event.respondWith((async () => {
    const cache = await caches.open(name)
    const response = await cache.match(shell ? new URL('index.html', scope).href : url.href)
    if (!response) return fetch(request)
    return request.headers.has('Range') ? mediaRange(request, response) : response
  })())
})
`)
console.log(`Offline manifest contains ${files.length} files.`)
