import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { Readable, Writable } from 'node:stream'
import { test } from 'node:test'
import { createHandler } from '../lib/api.js'
import { generatePptx } from '../lib/generate.js'
import { Store } from '../lib/store.js'

async function fixture() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'pptc-api-'))
  const filesDir = path.join(root, 'files')
  await fs.mkdir(filesDir, { recursive: true })
  const store = new Store(root)
  await store.ready
  const handler = createHandler(store, filesDir)
  return { root, filesDir, store, handler }
}

function makeReq(method, url, body) {
  const stream = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))])
  stream.method = method
  stream.url = url
  stream.headers = { 'content-type': 'application/json' }
  return stream
}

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
  const req = makeReq(method, url, body)
  const res = new FakeRes()
  await handler(req, res)
  const parsed = res.body && res.body.startsWith('{') ? JSON.parse(res.body) : undefined
  return { status: res.statusCode, headers: res.headers, body: res.body, json: parsed, res }
}

test('GET /state 返回 v2 默认快照', async () => {
  const { handler } = await fixture()
  const result = await call(handler, 'GET', '/api/ppt-companion/state')
  assert.equal(result.status, 200)
  assert.equal(result.json.data.persona, null)
  assert.deepEqual(result.json.data.preferences.pages, { mode: 'range', min: 8, max: 12, count: 12 })
  assert.equal(result.json.data.preferences.pageSize.preset, '16:9')
})

test('POST /persona 初始化并锁定，第二次返回 409', async () => {
  const { handler } = await fixture()
  const body = {
    name: '小澜',
    gender: 'female',
    personaType: 'lively',
    preferences: { pages: { mode: 'exact', count: 12 }, pageSize: { preset: 'custom', widthCm: 30, heightCm: 17 } },
  }
  const first = await call(handler, 'POST', '/api/ppt-companion/persona', body)
  assert.equal(first.status, 200)
  assert.equal(first.json.data.persona.name, '小澜')
  assert.equal(first.json.data.state.preferences.pageSize.widthCm, 30)
  const second = await call(handler, 'POST', '/api/ppt-companion/persona', body)
  assert.equal(second.status, 409)
})

test('偏好与带类型的记忆写入，并阻止非法输入', async () => {
  const { handler } = await fixture()
  const prefs = await call(handler, 'POST', '/api/ppt-companion/preferences', {
    pages: { mode: 'range', min: 6, max: 9 },
  })
  assert.equal(prefs.status, 200)
  assert.equal(prefs.json.data.preferences.pages.min, 6)

  const bad = await call(handler, 'POST', '/api/ppt-companion/preferences', { pageSize: { preset: 'nope' } })
  assert.equal(bad.status, 400)

  const memory = await call(handler, 'POST', '/api/ppt-companion/memories', {
    kind: 'slide',
    page: 3,
    text: '左图右文',
  })
  assert.equal(memory.status, 200)
  assert.equal(memory.json.data.memory.kind, 'slide')
  assert.equal(memory.json.data.state.memories.length, 1)

  const invalid = await call(handler, 'POST', '/api/ppt-companion/memories', { kind: 'slide', text: '没页码' })
  assert.equal(invalid.status, 400)

  const deleted = await call(handler, 'POST', `/api/ppt-companion/memories/${memory.json.data.memory.id}/delete`, {})
  assert.equal(deleted.status, 200)
  assert.equal(deleted.json.data.memories.length, 0)
})

test('上传参考文件并可通过 /uploads 读取', async () => {
  const { handler } = await fixture()
  const data = `data:image/png;base64,${Buffer.from('PNGDATA').toString('base64')}`
  const upload = await call(handler, 'POST', '/api/ppt-companion/uploads', { name: '参考图.png', data })
  assert.equal(upload.status, 200)
  assert.equal(upload.json.data.bytes, 7)

  const base = upload.json.data.path.split('/').pop()
  const read = await call(handler, 'GET', `/api/ppt-companion/uploads/${encodeURIComponent(base)}`)
  assert.equal(read.status, 200)
  assert.equal(read.headers['content-type'], 'image/png')

  const rejected = await call(handler, 'POST', '/api/ppt-companion/uploads', {
    name: 'bad.exe',
    data: Buffer.from('x').toString('base64'),
  })
  assert.equal(rejected.status, 400)
  assert.match(rejected.json.error.message, /只支持/)

  const pdf = await call(handler, 'POST', '/api/ppt-companion/uploads', {
    name: '讲义.pdf',
    data: Buffer.from('%PDF-1.4').toString('base64'),
  })
  assert.equal(pdf.status, 200)
})

test('文件下载：正常返回、路径穿越与缺失文件被拒', async () => {
  const { handler, filesDir } = await fixture()
  const name = '样例.pptx'
  await fs.writeFile(path.join(filesDir, name), Buffer.from('PPTX-BYTES'))

  const ok = await call(handler, 'GET', `/api/ppt-companion/files/${encodeURIComponent(name)}`)
  assert.equal(ok.status, 200)
  assert.match(ok.headers['content-type'], /presentationml/)
  assert.match(ok.headers['content-disposition'], /attachment/)

  const traversal = await call(handler, 'GET', '/api/ppt-companion/files/..%2F..%2Fetc%2Fpasswd')
  assert.equal(traversal.status, 400)

  const missing = await call(handler, 'GET', '/api/ppt-companion/files/none.pptx')
  assert.equal(missing.status, 404)
})

test('头像接口：设置 emoji 与拒绝非法类型', async () => {
  const { handler } = await fixture()
  await call(handler, 'POST', '/api/ppt-companion/persona', { name: '小澜', gender: 'female', personaType: 'lively' })
  const ok = await call(handler, 'POST', '/api/ppt-companion/persona/avatar', { avatar: { type: 'emoji', value: '🐳' } })
  assert.equal(ok.status, 200)
  assert.equal(ok.json.data.state.persona.avatar.value, '🐳')
  const bad = await call(handler, 'POST', '/api/ppt-companion/persona/avatar', { avatar: { type: 'image', value: 'x.exe' } })
  assert.equal(bad.status, 400)
})

test('重置人格：必须名字一致', async () => {
  const { handler } = await fixture()
  await call(handler, 'POST', '/api/ppt-companion/persona', { name: '小澜', gender: 'female', personaType: 'lively' })
  const wrong = await call(handler, 'POST', '/api/ppt-companion/reset', { name: '别人' })
  assert.equal(wrong.status, 400)
  const empty = await call(handler, 'POST', '/api/ppt-companion/reset', {})
  assert.equal(empty.status, 400)
  const done = await call(handler, 'POST', '/api/ppt-companion/reset', { name: '小澜' })
  assert.equal(done.status, 200)
  assert.equal(done.json.data.persona, null)
})

test('重置人格会清掉参考文件', async () => {
  const { handler, store } = await fixture()
  await call(handler, 'POST', '/api/ppt-companion/persona', { name: '小澜', gender: 'female', personaType: 'lively' })
  const upload = await call(handler, 'POST', '/api/ppt-companion/uploads', {
    name: '参考.png',
    data: Buffer.from('x').toString('base64'),
  })
  const path = upload.json.data.path
  await call(handler, 'POST', '/api/ppt-companion/reset', { name: '小澜' })
  const exists = await fs
    .access(path)
    .then(() => true)
    .catch(() => false)
  assert.equal(exists, false)
  assert.equal(store.read().persona, null)
})

test('未知路径返回 404，非法 JSON 返回 400', async () => {
  const { handler } = await fixture()
  const missing = await call(handler, 'GET', '/api/ppt-companion/nope')
  assert.equal(missing.status, 404)

  const stream = Readable.from([Buffer.from('{not json')])
  stream.method = 'POST'
  stream.url = '/api/ppt-companion/memories'
  const res = new FakeRes()
  await handler(stream, res)
  assert.equal(res.statusCode, 400)
})

test('模板列表与解析接口', async () => {
  const { store, handler } = await fixture()
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'pptc-template-'))
  const out = await generatePptx({ title: '模板', style: 'academic', slides: [{ title: '一页', bullets: ['要点：模板'] }] }, dir)
  const buffer = await fs.readFile(out.filePath)
  const saved = await store.saveUpload({
    name: '我的模板.pptx',
    data: `data:application/octet-stream;base64,${buffer.toString('base64')}`,
  })
  const listRes = await call(handler, 'GET', '/api/ppt-companion/templates')
  assert.equal(listRes.status, 200)
  assert.equal(listRes.json.data.items.length, 1)
  assert.equal(listRes.json.data.items[0].label, '我的模板.pptx')
  assert.equal(listRes.json.data.items[0].type, 'pptx')

  const analyzeRes = await call(handler, 'POST', '/api/ppt-companion/templates/analyze', { name: listRes.json.data.items[0].name })
  assert.equal(analyzeRes.status, 200)
  assert.ok(analyzeRes.json.data.theme.palette.accent)
  assert.ok(Object.keys(analyzeRes.json.data.colors).length > 0)

  const missing = await call(handler, 'POST', '/api/ppt-companion/templates/analyze', { name: '不存在.pptx' })
  assert.equal(missing.status, 404)
  assert.equal(saved.name, '我的模板.pptx')
})

test('作品接口：保存、修订、清空', async () => {
  const { store, handler } = await fixture()
  await store.setDeck({
    title: '测试作品',
    subtitle: '',
    author: '',
    style: 'business',
    fontSet: 'modern',
    pageSize: { preset: '16:9', widthCm: 33.87, heightCm: 19.05 },
    theme: null,
    slides: [
      { kind: 'content', title: '第一页', bullets: ['要点：甲'], note: '' },
      { kind: 'content', title: '第二页', bullets: ['要点：乙'], note: '' },
    ],
    revision: 1,
  })

  const before = await call(handler, 'GET', '/api/ppt-companion/deck')
  assert.equal(before.status, 200)
  assert.equal(before.json.data.deck.slides.length, 2)

  const revised = await call(handler, 'POST', '/api/ppt-companion/deck/revise', {
    page: 2,
    changes: { title: '改后的第二页', bullets: ['新要点'] },
  })
  assert.equal(revised.status, 200)
  assert.equal(revised.json.data.index, 1)
  assert.equal(revised.json.data.state.deck.slides[1].title, '改后的第二页')
  assert.equal(revised.json.data.state.deck.revision, 2)
  assert.ok(revised.json.data.fileName.endsWith('.pptx'))

  const cleared = await call(handler, 'POST', '/api/ppt-companion/deck/clear', {})
  assert.equal(cleared.status, 200)
  assert.equal(cleared.json.data.deck, null)

  const bad = await call(handler, 'POST', '/api/ppt-companion/deck/revise', { page: 9, changes: {} })
  assert.equal(bad.status, 400)
})

test('面板修订会同步工作区副本', async () => {
  const { store, handler } = await fixture()
  const wsDir = await fs.mkdtemp(path.join(os.tmpdir(), 'pptc-ws-'))
  const old = await generatePptx(
    { title: '工作区作品', slides: [{ title: '第一页', bullets: ['要点：甲'] }] },
    wsDir,
  )
  await store.setDeck({
    title: '工作区作品',
    subtitle: '',
    author: '',
    style: 'business',
    fontSet: 'modern',
    pageSize: { preset: '16:9', widthCm: 33.87, heightCm: 19.05 },
    theme: null,
    slides: [{ kind: 'content', title: '第一页', bullets: ['要点：甲'], note: '' }],
    fileName: old.fileName,
    filePath: old.filePath,
    workspaceFile: old.filePath,
    revision: 1,
  })

  const res = await call(handler, 'POST', '/api/ppt-companion/deck/revise', {
    page: 1,
    changes: { title: '工作区改后' },
  })
  assert.equal(res.status, 200)
  const deck = res.json.data.state.deck
  assert.equal(deck.slides[0].title, '工作区改后')
  assert.equal(path.dirname(deck.workspaceFile), wsDir)
  assert.equal(deck.workspaceFile, path.join(wsDir, deck.fileName))
  const bytes = await fs.readFile(deck.workspaceFile)
  assert.ok(bytes.length > 1000, '工作区应写入新的 pptx')
})

test('导入自己的 pptx 作为作品', async () => {
  const { store, handler } = await fixture()
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'pptc-import-api-'))
  const out = await generatePptx(
    { title: '导入测试', slides: [{ title: '一页', bullets: ['要点：甲'] }] },
    dir,
  )
  const buffer = await fs.readFile(out.filePath)
  const saved = await store.saveUpload({
    name: '我的作品.pptx',
    data: `data:application/octet-stream;base64,${buffer.toString('base64')}`,
  })

  const res = await call(handler, 'POST', '/api/ppt-companion/deck/import', { name: saved.path.split('/').pop() })
  assert.equal(res.status, 200)
  assert.ok(res.json.data.fileName.endsWith('.pptx'))
  assert.equal(res.json.data.state.deck.imported, true)
  assert.equal(res.json.data.state.deck.slides.length, 1)

  const missing = await call(handler, 'POST', '/api/ppt-companion/deck/import', { name: 'nope.pptx' })
  assert.equal(missing.status, 404)
  const bad = await call(handler, 'POST', '/api/ppt-companion/deck/import', { name: 'x.png' })
  assert.equal(bad.status, 400)
})

test('导入损坏的 pptx 返回 400 与中文提示', async () => {
  const { store, handler } = await fixture()
  const saved = await store.saveUpload({
    name: 'broken.pptx',
    data: Buffer.from('not-a-real-zip').toString('base64'),
  })
  const res = await call(handler, 'POST', '/api/ppt-companion/deck/import', {
    name: saved.path.split('/').pop(),
  })
  assert.equal(res.status, 400)
  assert.match(res.json.error.message, /读不出来/)
})
