import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import JSZip from 'jszip'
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
    { title: '字体', fontSet: 'literary', author: '澜鲸', style: 'minimal', slides: [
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

test('六种教学页型与图表都能生成', async () => {
  const dir = await filesDir()
  const out = await generatePptx(
    {
      title: '页型',
      slides: [
        { kind: 'practice', title: '练习', bullets: ['问题一？', '问题二？'], body: '答案一；答案二' },
        { kind: 'card', title: '卡片', cards: [{ title: '清', text: '清冷' }, { title: '静', text: '宁静' }] },
        { kind: 'timeline', title: '时间轴', items: [{ label: '1980', text: '初到' }, { label: '1990', text: '写作' }] },
        { kind: 'process', title: '流程', steps: ['定题', '列纲', '成稿'] },
        { kind: 'compare', title: '对比', left: { title: '甲', bullets: ['一', '二'] }, right: { title: '乙', bullets: ['三'] } },
        { kind: 'table', title: '表格', table: { headers: ['词', '音'], rows: [['混沌', 'hùn dùn']] } },
        { kind: 'chart', title: '柱状', chart: { type: 'bar', categories: ['春', '夏'], series: [{ name: '量', values: [1, 2] }] } },
      ],
    },
    dir,
  )
  assert.equal(out.slideCount, 8)
  assert.deepEqual(
    out.summary.slice(1).map((item) => item.kind),
    ['practice', 'card', 'timeline', 'process', 'compare', 'table', 'chart'],
  )
  const zip = await JSZip.loadAsync(await fs.readFile(out.filePath))
  const names = Object.keys(zip.files)
  assert.ok(names.some((name) => /^ppt\/charts\/chart\d+\.xml$/.test(name)), '应包含图表 XML')
  assert.ok(names.some((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name)))
})

test('主题版式偏移会改变标题与正文位置', async () => {
  const dir = await filesDir()
  const shifted = await generatePptx(
    {
      title: '版式',
      theme: {
        palette: { bg: '#FFFFFF', ink: '#111111', sub: '#666666', accent: '#22AA55', soft: '#E0F2E9' },
        fonts: { title: '宋体', body: '微软雅黑', quote: '楷体' },
        layout: { title: { x: 3, y: 2, w: 20, h: 2, sizePt: 28 }, body: { x: 3, y: 5, w: 20, h: 10 } },
      },
      slides: [{ title: '偏移页', bullets: ['要点：偏移'] }],
    },
    dir,
  )
  const zip = await JSZip.loadAsync(await fs.readFile(shifted.filePath))
  const slideXml = await zip.file('ppt/slides/slide2.xml').async('string')
  // 3cm ≈ 1080000 EMU（1cm = 360000 EMU）
  assert.ok(slideXml.includes('x="1080000"'), '标题应落在模板的横向位置')
})
