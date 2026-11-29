import JSZip from 'jszip'
import { parsePptxTemplate, themeFromTemplate } from './template.js'

const MAX_SLIDES = 60

function textsOf(slideXml) {
  const matches = [...slideXml.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)].map((match) =>
    match[1]
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/\s+/g, ' ')
      .trim(),
  )
  return matches.filter((text, index) => text && text !== matches[index - 1])
}

function isNoise(line) {
  if (!line) return true
  if (/^\d+\s*[\/／]\s*\d+$/.test(line)) return true
  if (/^\d{1,3}$/.test(line)) return true
  if (/^[·—\-–_\s]+$/.test(line)) return true
  return false
}

function pickTitle(lines) {
  const clean = lines.filter((line) => !isNoise(line) && line.length >= 2 && line.length <= 40)
  const bookish = clean.find((line) => /《/.test(line))
  if (bookish) return bookish
  const short = clean.find((line) => line.length <= 24 && !/[·／\/]/.test(line) && !/\u3000/.test(line))
  if (short) return short
  const first = clean[0] || lines.find((line) => !isNoise(line)) || ''
  return first.length > 38 ? `${first.slice(0, 36)}…` : first
}

function pickSubtitle(lines, title) {
  const rest = lines.filter((line) => line && line !== title && !isNoise(line) && line.length >= 6 && line.length <= 40)
  const sentence = rest.find((line) => /[，。！？]/.test(line))
  if (sentence) return sentence
  return rest.find((line) => !/^\d{4}[.\-/年]/.test(line)) || ''
}

function toSlide(lines, chrome) {
  const clean = lines.filter((line) => !isNoise(line) && !(chrome && chrome.has(line)))
  if (!clean.length) return { kind: 'content', title: '', bullets: [], note: '' }
  const title = pickTitle(clean)
  const bullets = clean.filter((line) => line !== title).slice(0, 12)
  return { kind: 'content', title, bullets, note: '' }
}

/**
 * 把用户自己的 .pptx 导入成可编辑的作品结构。
 * 只取文字（标题 + 要点），配色/字体/版式沿用模板解析结果。
 */
export async function importPptxDeck(buffer, name) {
  const zip = await JSZip.loadAsync(buffer)
  const names = Object.keys(zip.files)
    .filter((entry) => /^ppt\/slides\/slide\d+\.xml$/.test(entry))
    .sort((left, right) => {
      const a = Number(left.match(/slide(\d+)\.xml/)[1])
      const b = Number(right.match(/slide(\d+)\.xml/)[1])
      return a - b
    })
  if (!names.length) throw new Error('这个文件里没有可读取的幻灯片')

  const pages = []
  for (const entry of names.slice(0, MAX_SLIDES)) {
    const xml = await zip.file(entry).async('string')
    pages.push(textsOf(xml))
  }

  // 页眉页脚：在多页里重复出现的短句，不能当标题
  const counts = new Map()
  for (const lines of pages) {
    for (const line of new Set(lines)) counts.set(line, (counts.get(line) || 0) + 1)
  }
  const threshold = Math.max(3, Math.ceil(pages.length * 0.5))
  const chrome = new Set(
    [...counts.entries()]
      .filter(([line, count]) => count >= threshold && line.length <= 48)
      .map(([line]) => line),
  )

  let template = null
  try {
    template = await parsePptxTemplate(buffer)
  } catch {
    template = null
  }
  const theme = template ? themeFromTemplate(template) : null

  // 第一页拿来做封面标题；若只有一页就当作正文
  const coverLines = (pages[0] || []).filter((line) => !isNoise(line) && !chrome.has(line))
  const title = pickTitle(coverLines) || String(name || '我的作品').replace(/\.pptx$/i, '')
  const subtitle = pickSubtitle(coverLines, title)
  const rest = pages.length > 1 ? pages.slice(1) : [coverLines.slice(1)]
  const slides = rest.map((lines) => toSlide(lines, chrome)).filter((slide) => slide.title || slide.bullets.length)

  return {
    title,
    subtitle,
    slides: slides.length ? slides : [{ kind: 'content', title, bullets: [], note: '' }],
    theme,
    pageSize: template && template.size
      ? { preset: 'custom', ...template.size }
      : { preset: '16:9', widthCm: 33.87, heightCm: 19.05 },
    sizeCm: template && template.size ? template.size : { widthCm: 33.87, heightCm: 19.05 },
    emu: template && template.size ? template.size : null,
    source: name,
  }
}

