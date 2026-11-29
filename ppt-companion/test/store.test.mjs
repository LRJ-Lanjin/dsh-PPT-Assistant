import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { STORE_VERSION, Store, personaHash } from '../lib/store.js'
import { buildPrompt } from '../lib/prompt.js'

async function freshStore() {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'pptc-store-'))
  const store = new Store(root)
  await store.ready
  return { root, store }
}

test('人格创建后锁定，重复初始化返回 409', async () => {
  const { store } = await freshStore()
  const persona = await store.createPersona({ name: '小澜', gender: 'female', personaType: 'lively' })
  assert.equal(persona.name, '小澜')
  assert.equal(persona.hash, personaHash(persona))
  await assert.rejects(
    () => store.createPersona({ name: '别人', gender: 'male', personaType: 'scholar' }),
    (error) => error.status === 409,
  )
})

test('人格字段校验', async () => {
  const { store } = await freshStore()
  await assert.rejects(() => store.createPersona({ name: '  ', gender: 'female', personaType: 'lively' }), /名字/)
  await assert.rejects(() => store.createPersona({ name: '小澜', gender: 'x', personaType: 'lively' }), /性别/)
  await assert.rejects(() => store.createPersona({ name: '小澜', gender: 'female', personaType: 'x' }), /人格/)
})

test('页数与尺寸：区间、精确、自定义厘米', async () => {
  const { store } = await freshStore()
  await store.createPersona({ name: '小澜', gender: 'female', personaType: 'lively' })
  let prefs = await store.updatePreferences({ pages: { mode: 'range', min: 10, max: 14 } })
  assert.deepEqual(prefs.pages, { mode: 'range', min: 10, max: 14, count: 12 })

  prefs = await store.updatePreferences({ pages: { mode: 'exact', count: 18 } })
  assert.equal(prefs.pages.mode, 'exact')
  assert.equal(prefs.pages.count, 18)

  prefs = await store.updatePreferences({ pageSize: { preset: 'custom', widthCm: 40, heightCm: 22.5 } })
  assert.equal(prefs.pageSize.preset, 'custom')
  assert.equal(prefs.pageSize.widthCm, 40)

  prefs = await store.updatePreferences({ pageSize: { preset: '4:3' } })
  assert.equal(prefs.pageSize.widthCm, 25.4)
  assert.equal(prefs.pageSize.heightCm, 19.05)

  const clamped = await store.updatePreferences({ pages: { mode: 'exact', count: 99 } })
  assert.equal(clamped.pages.count, 60)
  const limit = await store.updatePreferences({ memoryLimit: 1 })
  assert.equal(limit.memoryLimit, 5)
})

test('记忆类型：风格 / 整份 PPT / 单页 / 禁忌', async () => {
  const { store } = await freshStore()
  const style = await store.addMemory({ kind: 'style', text: '蓝灰配色' })
  assert.equal(style.kind, 'style')
  const slide = await store.addMemory({ kind: 'slide', page: 3, text: '左图右文' })
  assert.equal(slide.page, 3)
  const deck = await store.addMemory({
    kind: 'deck',
    text: '照 Q3 复盘的结构',
    ref: { type: 'url', value: 'https://example.com/deck', label: 'Q3复盘' },
  })
  assert.equal(deck.ref.type, 'url')
  const taboo = await store.addMemory({ kind: 'taboo', text: '封面不要英文口号' })
  assert.equal(taboo.kind, 'taboo')
  assert.equal(store.read().memories.length, 4)

  await assert.rejects(() => store.addMemory({ kind: 'slide', text: '没有页码' }), /页码/)
  await assert.rejects(() => store.addMemory({ kind: 'style', text: 'x'.repeat(801) }), /800/)
  await assert.rejects(
    () => store.addMemory({ kind: 'deck', text: '坏链接', ref: { type: 'url', value: 'ftp://x' } }),
    /参考/,
  )
})

test('提议：类型与参考会一起进记忆；重复被检测', async () => {
  const { store } = await freshStore()
  await store.addMemory({ kind: 'style', text: '每页不超过 5 行' })
  const duplicate = await store.propose('memory', '每页不超过 5 行', { memoryKind: 'style' })
  assert.equal(duplicate.duplicate, true)

  const proposal = await store.propose('memory', '第 2 页的章节页很赞', {
    memoryKind: 'slide',
    page: 2,
  })
  assert.equal(store.read().proposals.length, 1)
  await store.confirmProposal(proposal.id)
  const saved = store.read().memories.at(-1)
  assert.equal(saved.kind, 'slide')
  assert.equal(saved.page, 2)
})

test('偏好提议确认后写入偏好并记历史', async () => {
  const { store } = await freshStore()
  const proposal = await store.propose('preference', '以后统一 30×17 厘米', {
    field: 'pageSize',
    value: { preset: 'custom', widthCm: 30, heightCm: 17 },
  })
  await store.confirmProposal(proposal.id)
  assert.equal(store.read().preferences.pageSize.widthCm, 30)
  assert.equal(store.read().history.at(-1).field, 'pageSize')

  await assert.rejects(
    () => store.propose('preference', '坏字段', { field: 'scenes', value: ['x'] }),
    /field/,
  )
})

test('确认提议时如果已有同样文本，不重复写入', async () => {
  const { store } = await freshStore()
  const proposal = await store.propose('memory', '每页不超过 5 行', { memoryKind: 'style' })
  await store.addMemory({ kind: 'style', text: '每页不超过 5 行' })
  const result = await store.confirmProposal(proposal.id)
  assert.equal(result.duplicate, true)
  assert.equal(store.read().memories.filter((item) => item.text === '每页不超过 5 行').length, 1)
  assert.equal(store.read().proposals.length, 0)
})

test('字体方案与中文思考偏好', async () => {
  const { store } = await freshStore()
  const prefs = await store.updatePreferences({ fontSet: 'literary', reasoningChinese: false })
  assert.equal(prefs.fontSet, 'literary')
  assert.equal(prefs.reasoningChinese, false)
  await assert.rejects(() => store.updatePreferences({ fontSet: 'weird' }), /fontSet/)
  const back = await store.updatePreferences({ reasoningChinese: true })
  assert.equal(back.reasoningChinese, true)
})

test('头像：emoji 与上传图片，重置人格后随人格清空', async () => {
  const { store } = await freshStore()
  await store.createPersona({ name: '小澜', gender: 'female', personaType: 'lively' })
  let avatar = await store.updateAvatar({ type: 'emoji', value: '🌸' })
  assert.deepEqual(avatar, { type: 'emoji', value: '🌸' })
  assert.equal(store.read().persona.avatar.value, '🌸')
  avatar = await store.updateAvatar({ type: 'image', value: '/tmp/uploads/a.png' })
  assert.equal(avatar.type, 'image')
  await assert.rejects(() => store.updateAvatar({ type: 'image', value: '/tmp/a.exe' }), /png/)
  await assert.rejects(() => store.updateAvatar({ type: 'weird' }), /头像类型/)
  await store.resetPersona('小澜')
  assert.equal(store.read().persona, null)
})

test('用户类型与自动记忆开关', async () => {
  const { store } = await freshStore()
  const prefs = await store.updatePreferences({ userType: 'teacher', autoPersonal: false, autoHistory: false })
  assert.equal(prefs.userType, 'teacher')
  assert.equal(prefs.autoPersonal, false)
  assert.equal(prefs.autoHistory, false)
  await assert.rejects(() => store.updatePreferences({ userType: 'alien' }), /userType/)
})

test('个人信息与共同经历可以自动写入', async () => {
  const { store } = await freshStore()
  const person = await store.addMemory({ kind: 'person', text: '用户生日 3 月 14 日' }, 'auto')
  const event = await store.addMemory({ kind: 'history', text: '2026-11-29 生成了《我与地坛》（22 页）' }, 'auto')
  assert.equal(person.source, 'auto')
  assert.equal(event.kind, 'history')
  assert.equal(store.read().memories.length, 2)
})

test('重置人格必须名字一致，清空全部状态', async () => {
  const { store } = await freshStore()
  await store.createPersona({ name: '小澜', gender: 'female', personaType: 'lively' })
  await store.addMemory({ kind: 'style', text: '一条记忆' })
  await assert.rejects(() => store.resetPersona('别人'), /不一致/)
  assert.equal(store.read().memories.length, 1)
  await store.resetPersona('小澜')
  assert.equal(store.read().persona, null)
  assert.equal(store.read().memories.length, 0)
  await assert.rejects(() => store.resetPersona('小澜'), (error) => error.status === 409)
})

test('v1 数据迁移到 v2：slideRange / aspect → pages / pageSize', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'pptc-migrate-'))
  const now = Date.now()
  const persona = { name: '小P', gender: 'female', personaType: 'lively', createdAt: now, lockedAt: now, hash: '' }
  persona.hash = personaHash(persona)
  const legacy = {
    version: 1,
    persona,
    preferences: { aspect: '4:3', slideRange: '12-20', scenes: ['teaching'] },
    memories: [{ id: 'm1', text: '旧记忆', createdAt: now, source: 'chat' }],
    proposals: [],
    history: [],
  }
  await fs.writeFile(path.join(root, 'store.json'), JSON.stringify(legacy))
  const store = new Store(root)
  await store.ready
  assert.equal(store.read().version, STORE_VERSION)
  assert.equal(store.read().preferences.pages.mode, 'range')
  assert.equal(store.read().preferences.pages.min, 12)
  assert.equal(store.read().preferences.pageSize.preset, '4:3')
  assert.equal(store.read().memories[0].kind, 'note')
})

test('提示词包含页数、尺寸与带类型的记忆', async () => {
  const { store } = await freshStore()
  assert.match(buildPrompt(store.read()), /未完成初始设置/)
  await store.createPersona({
    name: '小澜',
    gender: 'female',
    personaType: 'lively',
    preferences: {
      pages: { mode: 'exact', count: 12 },
      pageSize: { preset: 'custom', widthCm: 30, heightCm: 17 },
    },
  })
  await store.addMemory({ kind: 'taboo', text: '封面不要英文口号' })
  await store.addMemory({ kind: 'slide', page: 3, text: '左图右文' })
  const text = buildPrompt(store.read())
  assert.match(text, /dsh-PPT Assistant · 小澜/)
  assert.match(text, /12 页（精确页数）/)
  assert.match(text, /30×17 cm/)
  assert.match(text, /\[禁忌 \/ 必带\]/)
  assert.match(text, /\[具体某一页 · 第 3 页\]/)
  assert.match(text, /思考过程（reasoning）必须使用简体中文/)
  assert.match(text, /页数按目标来/)
  assert.match(text, /【PERSONA_LOAD】/)
  assert.match(text, /CETACEA_LOLI/)
  assert.match(text, /尾鳍/)
})
