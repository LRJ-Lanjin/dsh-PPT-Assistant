import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { reviseDeck } from '../lib/deck.js'

const deck = {
  title: '作品',
  subtitle: '',
  author: '',
  style: 'business',
  fontSet: 'modern',
  pageSize: { preset: '16:9', widthCm: 33.87, heightCm: 19.05 },
  theme: null,
  slides: [
    { kind: 'content', title: '第一页', bullets: ['要点：甲'], note: '' },
    { kind: 'table', title: '第二页', table: { headers: ['a'], rows: [['1']] }, note: '' },
  ],
  revision: 1,
}

async function dir() {
  return fs.mkdtemp(path.join(os.tmpdir(), 'pptc-deck-'))
}

test('改一页的标题与要点，只重建整份文件', async () => {
  const { slides, result, index } = await reviseDeck(
    deck,
    { page: 1, changes: { title: '改过的标题', bullets: ['新要点：乙'] } },
    await dir(),
  )
  assert.equal(index, 0)
  assert.equal(slides[0].title, '改过的标题')
  assert.deepEqual(slides[0].bullets, ['新要点：乙'])
  assert.equal(slides[1].title, '第二页')
  assert.equal(result.slideCount, 3)
})

test('删除与新增页', async () => {
  const deleted = await reviseDeck(deck, { page: 2, op: 'delete', changes: {} }, await dir())
  assert.equal(deleted.slides.length, 1)
  assert.equal(deleted.op, 'delete')

  const added = await reviseDeck(deck, { op: 'add', changes: { title: '新增页', bullets: ['要点：丙'] } }, await dir())
  assert.equal(added.slides.length, 3)
  assert.equal(added.slides[2].title, '新增页')
})

test('页码越界与删光都报错', async () => {
  await assert.rejects(() => reviseDeck(deck, { page: 9, changes: {} }, '/tmp'), /页码超出范围/)
  await assert.rejects(
    () => reviseDeck({ ...deck, slides: [deck.slides[0]] }, { page: 1, op: 'delete', changes: {} }, '/tmp'),
    /不能删光/,
  )
  await assert.rejects(() => reviseDeck(null, { page: 1, changes: {} }, '/tmp'), /还没有生成过作品/)
})

test('改动不会污染原 deck 对象', async () => {
  await reviseDeck(deck, { page: 1, changes: { title: '临时' } }, await dir())
  assert.equal(deck.slides[0].title, '第一页')
})
