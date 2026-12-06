import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

test('the production worker precaches every build file and serves the shell offline', async () => {
  const scope = 'https://example.test/agent-z/'
  const source = await readFile('dist/sw.js', 'utf8')
  const listeners = new Map()
  const entries = new Map()
  const cache = {
    async addAll(requests) {
      for (const request of requests) {
        const file = new URL(request.url).pathname.slice('/agent-z/'.length)
        entries.set(request.url, await readFile('dist/' + file))
      }
    },
    async match(key) {
      const body = entries.get(key)
      return body && new Response(body)
    },
  }

  runInNewContext(source, {
    URL, Request, Response,
    self: {
      registration: { scope },
      addEventListener: (event, handler) => listeners.set(event, handler),
      skipWaiting: async () => {},
    },
    caches: { open: async () => cache },
    fetch: async () => { throw new Error('Offline') },
  })

  async function handle(event, args = {}) {
    let work
    const capture = promise => { work = promise }
    listeners.get(event)({ ...args, waitUntil: capture, respondWith: capture })
    return work
  }

  await handle('install')
  const files = (await readdir('dist', { recursive: true, withFileTypes: true }))
    .filter(entry => entry.isFile() && entry.name !== 'sw.js')
    .map(entry => entry.parentPath === 'dist' ? entry.name : entry.parentPath.slice(5) + '/' + entry.name)
    .sort()
  assert.deepEqual([...entries.keys()].map(url => url.slice(scope.length)).sort(), files)

  const reports = []
  await handle('message', { data: 'CHECK_OFFLINE', ports: [{ postMessage: status => reports.push(status) }] })
  assert.deepEqual(reports, [true])

  const response = await handle('fetch', { request: {
    url: scope, method: 'GET', mode: 'navigate', headers: new Headers(),
  } })
  assert.match(await response.text(), /The Voyager Conspiracy/)

  entries.delete(scope + 'icon-192.png')
  await handle('message', { data: 'CHECK_OFFLINE', ports: [{ postMessage: status => reports.push(status) }] })
  assert.equal(reports.at(-1), true)
  assert.ok(entries.has(scope + 'icon-192.png'))

  const range = await handle('fetch', { request: new Request(scope + 'icon-192.png', {
    headers: { Range: 'bytes=0-7' },
  }) })
  assert.equal(range.status, 206)
  assert.equal((await range.arrayBuffer()).byteLength, 8)
})
