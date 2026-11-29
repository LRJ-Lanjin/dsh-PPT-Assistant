import { generatePptx } from './generate.js'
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
