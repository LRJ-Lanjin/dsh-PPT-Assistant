import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { generatePptx } from '../lib/generate.js'
import { importPptxDeck } from '../lib/import.js'

async function sample() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'pptc-import-'))
  const out = await generatePptx(
    {
      title: '白居易《长恨歌》品读',
      subtitle: '天长地久有时尽',
      slides: [
        { kind: 'content', title: '一页要点', bullets: ['汉皇重色思倾国', '杨家有女初长成'] },
        { kind: 'content', title: '二页要点', bullets: ['天生丽质难自弃'] },
      ],
    },
    dir,
  )
  return fs.readFile(out.filePath)
}

test('导入自己的 pptx：标题、副标题、正文页', async () => {
  const buffer = await sample()
  const deck = await importPptxDeck(buffer, '长恨歌.pptx')
  assert.equal(deck.title, '白居易《长恨歌》品读')
  assert.match(deck.subtitle, /天长地久/)
  assert.equal(deck.slides.length, 2)
  assert.equal(deck.slides[0].title, '一页要点')
  assert.ok(deck.slides[0].bullets.includes('汉皇重色思倾国'))
  assert.ok(deck.theme && deck.theme.palette.accent)
  assert.equal(deck.sizeCm.widthCm, 33.87)
})

test('没有幻灯片时给出明确错误', async () => {
  const JSZip = (await import('jszip')).default
  const zip = new JSZip()
  zip.file('docProps/app.xml', '<x/>')
  const buffer = await zip.generateAsync({ type: 'nodebuffer' })
  await assert.rejects(() => importPptxDeck(buffer, 'empty.pptx'), /没有可读取的幻灯片/)
})

test('导入后能用 reviseDeck 改页', async () => {
  const { reviseDeck } = await import('../lib/deck.js')
  const buffer = await sample()
  const imported = await importPptxDeck(buffer, '长恨歌.pptx')
  const deck = {
    title: imported.title,
    subtitle: imported.subtitle,
    author: '',
    style: 'business',
    fontSet: 'modern',
    pageSize: imported.pageSize,
    theme: imported.theme,
    slides: imported.slides,
    revision: 1,
  }
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'pptc-import-rev-'))
  const { slides, result } = await reviseDeck(deck, { page: 1, changes: { title: '改过的第一页' } }, dir)
  assert.equal(slides[0].title, '改过的第一页')
  assert.equal(slides[1].title, '二页要点')
  assert.equal(result.slideCount, 3)
})
