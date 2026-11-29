import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { Readable, Writable } from 'node:stream'
import { test } from 'node:test'
import { createHandler } from '../lib/api.js'
import { Store } from '../lib/store.js'

class FakeRes extends Writable {
  constructor() {
    super()
    this.statusCode = 200
    this.headers = {}
    this.chunks = []
  }
  _write(chunk, _encoding, callback) {
    this.chunks.push(Buffer.from(chunk))
    callback()
  }
  setHeader(name, value) {
    this.headers[name.toLowerCase()] = value
  }
  get body() {
    return Buffer.concat(this.chunks).toString('utf8')
  }
}

async function call(handler, method, url, body) {
  const stream = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))])
  stream.method = method
  stream.url = url
  stream.headers = {}
  const res = new FakeRes()
  await handler(stream, res)
  return { status: res.statusCode, json: JSON.parse(res.body || '{}') }
}

async function fixture() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'pptc-update-'))
  const filesDir = path.join(root, 'files')
  await fs.mkdir(filesDir, { recursive: true })
  const store = new Store(root)
  await store.ready
  return { handler: createHandler(store, filesDir), store }
}

async function serve(body, type) {
  const server = http.createServer((req, res) => {
    res.statusCode = 200
    res.setHeader('content-type', type)
    res.end(body)
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  return { url: `http://127.0.0.1:${port}/version.json`, close: () => new Promise((r) => server.close(r)) }
}

test('更新检查：JSON 版本号并判断有新版本', async () => {
  const { handler } = await fixture()
  const srv = await serve(JSON.stringify({ version: '0.5.3', downloadUrl: 'https://example.com/dl', notes: '新增头像' }), 'application/json')
  try {
    const res = await call(handler, 'POST', '/api/ppt-companion/update/check', { url: srv.url })
    assert.equal(res.status, 200)
    assert.equal(res.json.data.current, '0.5.2')
    assert.equal(res.json.data.latest, '0.5.3')
    assert.equal(res.json.data.hasUpdate, true)
    assert.equal(res.json.data.downloadUrl, 'https://example.com/dl')
  } finally {
    await srv.close()
  }
})

test('更新检查：纯文本版本号与「已是最新」', async () => {
  const { handler } = await fixture()
  const srv = await serve('v0.5.2\n', 'text/plain')
  try {
    const res = await call(handler, 'POST', '/api/ppt-companion/update/check', { url: srv.url })
    assert.equal(res.status, 200)
    assert.equal(res.json.data.latest, '0.5.2')
    assert.equal(res.json.data.hasUpdate, false)
  } finally {
    await srv.close()
  }
})

test('更新检查：GitHub Releases 格式（tag_name / body / html_url）', async () => {
  const { handler } = await fixture()
  const srv = await serve(
    JSON.stringify({ tag_name: 'v0.5.3', body: '## 新增\n- 头像', html_url: 'https://github.com/x/y/releases/tag/v0.4.0' }),
    'application/json',
  )
  try {
    const res = await call(handler, 'POST', '/api/ppt-companion/update/check', { url: srv.url })
    assert.equal(res.status, 200)
    assert.equal(res.json.data.latest, '0.5.3')
    assert.equal(res.json.data.hasUpdate, true)
    assert.match(res.json.data.downloadUrl, /github\.com/)
    assert.match(res.json.data.notes, /新增/)
  } finally {
    await srv.close()
  }
})

test('修订号比较：0.5.3 比 0.5.2 新，0.5.2 不算更新', async () => {
  const { handler } = await fixture()

  const same = await serve(JSON.stringify({ tag_name: 'v0.5.2' }), 'application/json')
  try {
    const res = await call(handler, 'POST', '/api/ppt-companion/update/check', { url: same.url })
    assert.equal(res.json.data.latest, '0.5.2')
    assert.equal(res.json.data.hasUpdate, false, '当前就是 0.5.2')
  } finally {
    await same.close()
  }

  const patch = await serve(JSON.stringify({ tag_name: 'v0.5.3' }), 'application/json')
  try {
    const res = await call(handler, 'POST', '/api/ppt-companion/update/check', { url: patch.url })
    assert.equal(res.json.data.latest, '0.5.3')
    assert.equal(res.json.data.hasUpdate, true, '修订号变大应判定为更新')
  } finally {
    await patch.close()
  }
})

test('更新检查：未配置地址与非法地址被拒', async () => {
  const { handler } = await fixture()
  const empty = await call(handler, 'POST', '/api/ppt-companion/update/check', { url: '' })
  assert.equal(empty.status, 400)
  assert.match(empty.json.error.message, /更新地址/)

  const bad = await call(handler, 'POST', '/api/ppt-companion/update/check', { url: 'ftp://x' })
  assert.equal(bad.status, 400)
})

test('更新检查：更新源连不上时给 502', async () => {
  const { handler } = await fixture()
  const res = await call(handler, 'POST', '/api/ppt-companion/update/check', { url: 'http://127.0.0.1:1/version.json' })
  assert.equal(res.status, 502)
})

test('updateUrl 偏好校验', async () => {
  const { store } = await fixture()
  const prefs = await store.updatePreferences({ updateUrl: 'https://example.com/v.json' })
  assert.equal(prefs.updateUrl, 'https://example.com/v.json')
  await assert.rejects(() => store.updatePreferences({ updateUrl: 'ftp://x' }), /http/)
})
