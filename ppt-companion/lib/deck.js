import fsp from 'node:fs/promises'
import path from 'node:path'
import { generatePptx } from './generate.js'
import { importPptxDeck } from './import.js'
import { normalizeSlides } from './slides.js'

/** 把一条 changes 合并进原页并重新生成整份文件。 */
export async function reviseDeck(deck, input, filesDir) {
  if (!deck) throw new Error('还没有生成过作品，先用 ppt_generate 生成一份')
  const op = ['update', 'delete', 'add'].includes(input.op) ? input.op : 'update'
  const slides = (deck.slides || []).map((slide) => JSON.parse(JSON.stringify(slide)))
  const changes = input.changes && typeof input.changes === 'object' ? input.changes : {}
  const index = Number(input.page) - 1

  if (op === 'add') {
    const [slide] = normalizeSlides([{ ...changes, title: changes.title || '新增页' }])
    slides.push(slide)
  } else {
    if (!Number.isInteger(index) || index < 0 || index >= slides.length) {
      throw new Error(`页码超出范围：当前共 ${slides.length} 页正文`)
    }
    if (op === 'delete') {
      slides.splice(index, 1)
    } else {
      const merged = { ...slides[index] }
      for (const [key, value] of Object.entries(changes)) {
        if (value !== undefined && value !== null) merged[key] = value
      }
      const [slide] = normalizeSlides([merged])
      slides[index] = slide
    }
  }
  if (!slides.length) throw new Error('不能删光所有页，至少保留一页正文')

  const result = await generatePptx(
    {
      title: deck.title,
      subtitle: deck.subtitle,
      author: deck.author,
      style: deck.style,
      pageSize: deck.pageSize,
      theme: deck.theme,
      fontSet: deck.fontSet,
      slides,
    },
    filesDir,
  )
  return { slides, result, op, index }
}

/** 把用户上传的 .pptx 导入成当前作品（同时生成一份可下载的新文件）。 */
export async function importDeck(store, filesDir, name) {
  const buffer = await fsp.readFile(path.join(store.uploadsDir, name)).catch(() => null)
  if (!buffer) throw Object.assign(new Error('文件不存在，先在「记忆」页上传'), { status: 404 })
  let imported
  try {
    imported = await importPptxDeck(buffer, name)
  } catch (error) {
    throw Object.assign(new Error(`这个 pptx 读不出来：${error.message || '文件可能已损坏'}`), { status: 400 })
  }
  const result = await generatePptx(
    {
      title: imported.title,
      subtitle: imported.subtitle,
      author: '',
      style: 'business',
      fontSet: 'modern',
      pageSize: imported.pageSize,
      theme: imported.theme,
      slides: imported.slides,
    },
    filesDir,
  )
  const deck = {
    title: imported.title,
    subtitle: imported.subtitle,
    author: '',
    style: 'business',
    fontSet: 'modern',
    pageSize: imported.pageSize,
    theme: imported.theme,
    template: name,
    slides: imported.slides,
    fileName: result.fileName,
    filePath: result.filePath,
    workspaceFile: '',
    imported: true,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    revision: 1,
  }
  await store.setDeck(deck)
  return { deck, result }
}
