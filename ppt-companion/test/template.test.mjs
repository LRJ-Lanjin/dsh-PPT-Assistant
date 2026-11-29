import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { PNG } from 'pngjs'
import { generatePptx } from '../lib/generate.js'
import { analyzeTemplate, imagePalette, parsePptxTemplate, themeFromTemplate } from '../lib/template.js'

async function makeDeck(style = 'academic') {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'pptc-tpl-'))
  const out = await generatePptx(
    { title: '模板', style, slides: [{ title: '一页', bullets: ['要点：测试'] }] },
    dir,
  )
  return fs.readFile(out.filePath)
}

test('解析自己生成的 pptx：尺寸、配色、字体齐备', async () => {
  const buffer = await makeDeck()
  const parsed = await parsePptxTemplate(buffer)
  assert.equal(parsed.kind, 'pptx')
  assert.ok(parsed.size.widthCm > 30 && parsed.size.heightCm > 18)
  assert.ok(Object.keys(parsed.colors).length >= 8)
  assert.ok(parsed.colors.accent1)
  assert.ok(parsed.fonts.title && parsed.fonts.body)
})

test('模板配色映射成主题：浅底浅墨、深底白字', () => {
  const light = themeFromTemplate({
    colors: { dk1: '1B2A41', lt1: 'FFFFFF', accent1: '2F6BB0' },
    fonts: { title: '宋体', body: '微软雅黑' },
    layout: null,
  })
  assert.equal(light.palette.bg, '#FFFFFF')
  assert.equal(light.palette.ink, '#1B2A41')
  assert.equal(light.palette.accent, '#2F6BB0')

  const dark = themeFromTemplate({
    colors: { dk1: 'FFFFFF', lt1: '0E1524', accent1: '4FC3F7' },
    slideBg: '0E1524',
    fonts: { title: '', body: '' },
    layout: null,
  })
  assert.equal(dark.palette.bg, '#0E1524')
  assert.equal(dark.palette.ink, '#FFFFFF')
})

test('拉丁字体不会覆盖中文字体', () => {
  const theme = themeFromTemplate({
    colors: { dk1: '000000', lt1: 'FFFFFF', accent1: '4F81BD' },
    fonts: { title: 'Calibri', body: 'Arial' },
    layout: null,
  })
  assert.equal(theme.fonts.body, '微软雅黑')
})

test('图片取色：纯色图能取回主色', () => {
  const png = new PNG({ width: 30, height: 30 })
  for (let index = 0; index < png.data.length; index += 4) {
    png.data[index] = 200
    png.data[index + 1] = 40
    png.data[index + 2] = 40
    png.data[index + 3] = 255
  }
  const colors = imagePalette(PNG.sync.write(png)).colors
  assert.ok(colors[0].startsWith('#C8'))
})

test('analyzeTemplate 支持 pptx 与图片两种输入', async () => {
  const pptx = await analyzeTemplate('deck.pptx', await makeDeck())
  assert.equal(pptx.kind, 'pptx')
  assert.ok(pptx.theme.palette.accent)

  const png = new PNG({ width: 20, height: 20 })
  for (let index = 0; index < png.data.length; index += 4) {
    png.data[index] = 20
    png.data[index + 1] = 120
    png.data[index + 2] = 220
    png.data[index + 3] = 255
  }
  const image = await analyzeTemplate('cover.png', PNG.sync.write(png))
  assert.equal(image.kind, 'image')
  assert.ok(image.palette.length > 0)
})

test('带模板主题生成：背景与字体写进文件', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'pptc-theme-'))
  const out = await generatePptx(
    {
      title: '套模板',
      theme: {
        palette: { bg: '#0E1524', ink: '#F2F6FF', sub: '#A9B6CE', accent: '#4FC3F7', soft: '#1B2A40' },
        fonts: { title: '宋体', body: '微软雅黑', quote: '楷体' },
        layout: {
          title: { x: 1.27, y: 0.76, w: 22.86, h: 3.18, sizePt: 0 },
          body: { x: 1.27, y: 4.45, w: 22.86, h: 12.57 },
        },
      },
      slides: [{ title: '深色页', bullets: ['要点：验证主题'] }],
    },
    dir,
  )
  const bytes = await fs.readFile(out.filePath)
  assert.ok(bytes.includes(Buffer.from('0E1524')))
  assert.ok(bytes.includes(Buffer.from('宋体')))
})
