import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { generatePptx, resolveSize } from '../lib/generate.js'

async function filesDir() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'pptc-gen-'))
  return dir
}

const slides = [
  { kind: 'content', title: '一页要点', bullets: ['要点：说明', '第二条：说明'] },
  { kind: 'closing', title: '谢谢' },
]

test('自定义尺寸写进 pptx 的 slide size', async () => {
  const dir = await filesDir()
  const size = resolveSize({ widthCm: 30, heightCm: 17 })
  assert.deepEqual(size, { widthCm: 30, heightCm: 17 })
  const out = await generatePptx({ title: '尺寸', pageSize: size, style: 'minimal', slides }, dir)
  assert.equal(out.pageSize.widthCm, 30)
  assert.equal(out.pageSize.heightCm, 17)
  assert.equal(out.slideCount, 3)
  const bytes = await fs.readFile(out.filePath)
  assert.ok(bytes.length > 10000)
})

test('同名同分钟生成不会覆盖，文件名自动加序号', async () => {
  const dir = await filesDir()
  const first = await generatePptx({ title: '同名', style: 'minimal', slides }, dir)
  const second = await generatePptx({ title: '同名', style: 'minimal', slides }, dir)
  assert.notEqual(first.fileName, second.fileName)
  assert.match(second.fileName, /-2\.pptx$/)
  const entries = await fs.readdir(dir)
  assert.equal(entries.length, 2)
})

test('预设尺寸落到厘米', () => {
  assert.deepEqual(resolveSize({ preset: '4:3' }), { widthCm: 25.4, heightCm: 19.05 })
  assert.deepEqual(resolveSize({ preset: 'A4' }), { widthCm: 21, heightCm: 29.7 })
  // 越界尺寸被钳制
  const clamped = resolveSize({ widthCm: 1, heightCm: 999 })
  assert.equal(clamped.widthCm, 5)
  assert.equal(clamped.heightCm, 100)
})

test('文学字体方案会把宋体/楷体写进 pptx', async () => {
  const dir = await filesDir()
  const out = await generatePptx(
    { title: '字体', fontSet: 'literary', author: '刘润嘉', style: 'minimal', slides: [
      { kind: 'quote', title: '金句', quote: '秋天，无论在什么地方的秋天，总是好的。', subtitle: '郁达夫' },
      { kind: 'closing', title: '谢谢' },
    ] },
    dir,
  )
  const bytes = await fs.readFile(out.filePath)
  assert.ok(bytes.includes(Buffer.from('宋体')))
  assert.ok(bytes.includes(Buffer.from('楷体')))
})

test('空 slides 直接报错', async () => {
  const dir = await filesDir()
  await assert.rejects(() => generatePptx({ title: '空', slides: [] }, dir), /至少需要一页/)
})
