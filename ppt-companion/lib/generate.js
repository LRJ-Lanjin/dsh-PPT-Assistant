import fs from 'node:fs/promises'
import path from 'node:path'
import PptxGenJS from 'pptxgenjs'

export const CM = 2.54

const FONT_SETS = {
  modern: { title: '微软雅黑', body: '微软雅黑', quote: '微软雅黑' },
  literary: { title: '宋体', body: '微软雅黑', quote: '楷体' },
}

const PALETTES = {
  business: { bg: 'F7F8FA', ink: '1B2A41', sub: '5A6B80', accent: '2F6BB0', soft: 'DCE7F5' },
  academic: { bg: 'FFFFFF', ink: '1F2933', sub: '52606D', accent: '8C1C13', soft: 'F3E3E0' },
  tech: { bg: '0E1524', ink: 'F2F6FF', sub: 'A9B6CE', accent: '4FC3F7', soft: '1B2A40' },
  minimal: { bg: 'FBFAF7', ink: '161616', sub: '6B6B6B', accent: '161616', soft: 'EDEBE5' },
  playful: { bg: 'FFF8F0', ink: '3A2E39', sub: '6B5B66', accent: 'E4572E', soft: 'FBDCCF' },
}

const PRESET_CM = {
  '16:9': { widthCm: 33.87, heightCm: 19.05 },
  '4:3': { widthCm: 25.4, heightCm: 19.05 },
  A4: { widthCm: 21.0, heightCm: 29.7 },
}

export const MIN_CM = 5
export const MAX_CM = 100

export function resolveSize(input) {
  if (input && Number(input.widthCm) > 0 && Number(input.heightCm) > 0) {
    const widthCm = Math.min(MAX_CM, Math.max(MIN_CM, Number(input.widthCm)))
    const heightCm = Math.min(MAX_CM, Math.max(MIN_CM, Number(input.heightCm)))
    return { widthCm, heightCm }
  }
  const preset = PRESET_CM[input?.preset] || PRESET_CM['16:9']
  return { ...preset }
}

function pad(value) {
  return String(value).padStart(2, '0')
}

export function sanitizeFileName(title) {
  const base = String(title || '演示文稿')
    .replace(/[\\/:*?"<>|\r\n\t]/g, ' ')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .trim()
    .slice(0, 40)
  return base || '演示文稿'
}

function stamp(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`
}

function splitBullet(text) {
  const raw = String(text || '').trim()
  if (!raw) return null
  const match = raw.match(/^([^：:]{2,18})[：:]\s*(.+)$/)
  if (!match) return { label: '', body: raw }
  return { label: match[1], body: match[2] }
}

function bulletRuns(text, options) {
  const parts = splitBullet(text)
  if (!parts) return null
  if (!parts.label) return [{ text: parts.body, options }]
  return [
    { text: `${parts.label}：`, options: { ...options, bold: true } },
    { text: parts.body, options },
  ]
}

function autoFontSize(bullets, areaHeight) {
  const count = bullets.length
  const chars = bullets.join('').length
  const byCount = count <= 3 ? 20 : count <= 5 ? 18 : count <= 7 ? 16 : 14
  const byChars = chars > 320 ? 13 : chars > 220 ? 15 : chars > 140 ? 17 : 20
  const byHeight = areaHeight >= 5 ? 20 : areaHeight >= 3 ? 18 : 16
  return Math.max(12, Math.min(byCount, byChars, byHeight))
}

/**
 * 生成一份 .pptx。返回 { fileName, filePath, bytes, slideCount, summary }。
 * 尺寸支持预设与自定义厘米；页数由 slides 决定。
 */
export async function generatePptx(options, filesDir) {
  const deck = options || {}
  const slides = Array.isArray(deck.slides) ? deck.slides : []
  if (!slides.length) throw new Error('至少需要一页正文内容')

  const size = resolveSize(deck.pageSize || { preset: deck.aspect })
  const w = size.widthCm / CM
  const h = size.heightCm / CM
  const portrait = h > w * 1.05
  const palette = PALETTES[deck.style] || PALETTES.business
  const fonts = FONT_SETS[deck.fontSet] || FONT_SETS.modern
  const fTitle = fonts.title
  const fBody = fonts.body
  const fQuote = fonts.quote
  const margin = Math.min(1.0, Math.max(0.5, w * 0.07))
  const titleY = Math.max(0.45, h * 0.085)

  const pptx = new PptxGenJS()
  pptx.author = deck.author || 'dsh-PPT Assistant'
  pptx.company = 'DeepSeek Harness'
  pptx.title = deck.title || '演示文稿'
  pptx.subject = deck.subtitle || ''
  pptx.lang = 'zh-CN'
  pptx.theme = { headFontFace: fTitle, bodyFontFace: fBody, lang: 'zh-CN' }
  pptx.defineLayout({ name: 'PPT_COMPANION', width: w, height: h })
  pptx.layout = 'PPT_COMPANION'

  const created = new Date()
  const dateText = `${created.getFullYear()}.${pad(created.getMonth() + 1)}.${pad(created.getDate())}`
  const titleSize = portrait ? 30 : 34
  const summary = []

  const paint = (slide) => {
    slide.background = { color: palette.bg }
    return slide
  }

  const pageNumber = (slide, index, total) => {
    slide.addText(`${index + 1} / ${total}`, {
      x: w - margin - 1.1,
      y: h - 0.45,
      w: 1.1,
      h: 0.3,
      align: 'right',
      fontFace: fBody,
      fontSize: 9,
      color: palette.sub,
    })
  }

  const titleBlock = (slide, title, subtitle, sizeOverride) => {
    slide.addShape(pptx.ShapeType.rect, {
      x: margin,
      y: titleY + 0.02,
      w: 0.09,
      h: portrait ? 0.5 : 0.42,
      fill: { color: palette.accent },
      line: { color: palette.accent, width: 0 },
    })
    slide.addText(title, {
      x: margin + 0.24,
      y: titleY - 0.06,
      w: w - margin * 2 - 0.24,
      h: subtitle ? 0.55 : 0.7,
      fontFace: fTitle,
      fontSize: sizeOverride || (portrait ? 22 : 24),
      bold: true,
      color: palette.ink,
      valign: 'middle',
      fit: 'shrink',
    })
    if (subtitle) {
      slide.addText(subtitle, {
        x: margin + 0.24,
        y: titleY + 0.5,
        w: w - margin * 2 - 0.24,
        h: 0.36,
        fontFace: fBody,
        fontSize: 11,
        color: palette.sub,
        valign: 'middle',
        fit: 'shrink',
      })
    }
  }

  /* 封面 */
  const cover = paint(pptx.addSlide())
  const coverTitle = deck.title || '演示文稿'
  cover.addShape(pptx.ShapeType.rect, {
    x: margin,
    y: h * 0.34,
    w: 0.9,
    h: 0.07,
    fill: { color: palette.accent },
    line: { color: palette.accent, width: 0 },
  })
  cover.addText(coverTitle, {
    x: margin,
    y: h * 0.36,
    w: w - margin * 2,
    h: h * 0.3,
    fontFace: fTitle,
    fontSize: titleSize,
    bold: true,
    color: palette.ink,
    valign: 'top',
    fit: 'shrink',
  })
  if (deck.subtitle) {
    cover.addText(deck.subtitle, {
      x: margin,
      y: h * 0.68,
      w: w - margin * 2,
      h: 0.6,
      fontFace: fBody,
      fontSize: 15,
      color: palette.sub,
      fit: 'shrink',
    })
  }
  cover.addText([deck.author, dateText].filter(Boolean).join('   ·   '), {
    x: margin,
    y: h - 0.62,
    w: w - margin * 2,
    h: 0.3,
    fontFace: fBody,
    fontSize: 10,
    color: palette.sub,
  })
  cover.addNotes(deck.notes || '')
  summary.push({ index: 1, kind: 'cover', title: coverTitle })

  /* 正文 */
  slides.forEach((item, index) => {
    const kind = item.kind || 'content'
    const slide = paint(pptx.addSlide())

    if (kind === 'section') {
      slide.addText(String(index + 1).padStart(2, '0'), {
        x: margin,
        y: h * 0.24,
        w: w - margin * 2,
        h: h * 0.22,
        fontFace: fBody,
        fontSize: 64,
        bold: true,
        color: palette.soft,
      })
      slide.addText(item.title || '', {
        x: margin,
        y: h * 0.46,
        w: w - margin * 2,
        h: 1.2,
        fontFace: fBody,
        fontFace: fTitle,
        fontSize: portrait ? 26 : 30,
        bold: true,
        color: palette.ink,
        fit: 'shrink',
      })
      if (item.subtitle) {
        slide.addText(item.subtitle, {
          x: margin,
          y: h * 0.46 + 1.15,
          w: w - margin * 2,
          h: 0.6,
          fontFace: fBody,
          fontSize: 13,
          color: palette.sub,
          fit: 'shrink',
        })
      }
    } else if (kind === 'quote') {
      slide.addText('“', {
        x: margin,
        y: h * 0.16,
        w: 1,
        h: 1,
        fontFace: fBody,
        fontSize: 72,
        bold: true,
        color: palette.accent,
      })
      slide.addText(item.quote || item.subtitle || item.title || '', {
        x: margin + 0.3,
        y: h * 0.3,
        w: w - margin * 2 - 0.6,
        h: h * 0.4,
        fontFace: fQuote,
        fontSize: portrait ? 22 : 26,
        color: palette.ink,
        valign: 'top',
        fit: 'shrink',
      })
      if (item.subtitle) {
        slide.addText(`—— ${item.subtitle}`, {
          x: margin + 0.3,
          y: h * 0.72,
          w: w - margin * 2 - 0.6,
          h: 0.4,
          align: 'right',
          fontFace: fBody,
          fontSize: 12,
          color: palette.sub,
        })
      }
    } else if (kind === 'stats') {
      titleBlock(slide, item.title || '', item.subtitle)
      const stats = (item.stats || []).slice(0, 4)
      const top = titleY + (item.subtitle ? 1.15 : 0.95)
      const area = h - top - 0.75
      const columns = stats.length > 2 ? 2 : Math.max(1, stats.length)
      const rows = Math.ceil(stats.length / columns) || 1
      const cellW = (w - margin * 2) / columns
      const cellH = area / rows
      stats.forEach((stat, statIndex) => {
        const col = statIndex % columns
        const row = Math.floor(statIndex / columns)
        const x = margin + col * cellW
        const y = top + row * cellH
        slide.addShape(pptx.ShapeType.rect, {
          x: x + 0.02,
          y: y + 0.08,
          w: cellW - 0.24,
          h: cellH - 0.3,
          fill: { color: palette.soft },
          line: { color: palette.soft, width: 0 },
        })
        slide.addText(String(stat.value ?? ''), {
          x: x + 0.16,
          y: y + 0.16,
          w: cellW - 0.5,
          h: cellH * 0.52,
          fontFace: fBody,
          fontSize: 30,
          bold: true,
          color: palette.accent,
          fit: 'shrink',
        })
        slide.addText(String(stat.label ?? ''), {
          x: x + 0.16,
          y: y + cellH * 0.62,
          w: cellW - 0.5,
          h: cellH * 0.28,
          fontFace: fBody,
          fontSize: 11,
          color: palette.sub,
          fit: 'shrink',
        })
      })
    } else if (kind === 'closing') {
      slide.addText(item.title || '谢谢', {
        x: margin,
        y: h * 0.36,
        w: w - margin * 2,
        h: 1,
        fontFace: fBody,
        fontFace: fTitle,
        fontSize: 40,
        bold: true,
        color: palette.ink,
        fit: 'shrink',
      })
      if (item.subtitle) {
        slide.addText(item.subtitle, {
          x: margin,
          y: h * 0.58,
          w: w - margin * 2,
          h: 0.5,
          fontFace: fBody,
          fontSize: 14,
          color: palette.sub,
          fit: 'shrink',
        })
      }
      slide.addShape(pptx.ShapeType.rect, {
        x: margin,
        y: h * 0.74,
        w: 0.9,
        h: 0.06,
        fill: { color: palette.accent },
        line: { color: palette.accent, width: 0 },
      })
      if (deck.author) {
        slide.addText(deck.author, {
          x: margin,
          y: h - 0.95,
          w: w - margin * 2,
          h: 0.3,
          fontFace: fBody,
          fontSize: 10,
          color: palette.sub,
        })
      }
    } else {
      titleBlock(slide, item.title || '', item.subtitle)
      const bullets = Array.isArray(item.bullets)
        ? item.bullets.map((text) => String(text)).filter((text) => text.trim())
        : []
      const top = titleY + (item.subtitle ? 1.25 : 1.05)
      const area = h - top - 0.8
      if (bullets.length) {
        const sizeFont = autoFontSize(bullets, area)
        const runs = []
        for (const text of bullets) {
          const parts = bulletRuns(text, {
            fontFace: fBody,
            fontSize: sizeFont,
            color: palette.ink,
            breakLine: true,
          })
          if (!parts) continue
          runs.push([
            { text: '•  ', options: { ...parts[0].options, bold: false, color: palette.accent } },
            ...parts.map((run, runIndex) => ({
              text: run.text,
              options: { ...run.options, breakLine: runIndex === parts.length - 1 },
            })),
          ])
        }
        const flat = runs.flat()
        if (flat.length) {
          slide.addText(flat, {
            x: margin,
            y: top,
            w: w - margin * 2,
            h: area,
            fontFace: fBody,
            fontSize: sizeFont,
            color: palette.ink,
            valign: 'top',
            fit: 'shrink',
            paraSpaceAfter: sizeFont * 0.45,
            lineSpacingMultiple: 1.15,
          })
        }
      } else if (item.body) {
        slide.addText(String(item.body), {
          x: margin,
          y: top,
          w: w - margin * 2,
          h: area,
          fontFace: fBody,
          fontSize: 16,
          color: palette.ink,
          valign: 'top',
          fit: 'shrink',
          lineSpacingMultiple: 1.25,
        })
      }
    }

    if (kind !== 'closing') pageNumber(slide, index + 1, slides.length + 1)
    slide.addNotes(item.note || '')
    summary.push({ index: index + 2, kind, title: item.title || '' })
  })

  const baseName = `${stamp(created)}-${sanitizeFileName(deck.title)}`
  await fs.mkdir(filesDir, { recursive: true })
  let fileName = `${baseName}.pptx`
  let filePath = path.join(filesDir, fileName)
  for (let index = 2; index < 50; index += 1) {
    try {
      await fs.access(filePath)
      fileName = `${baseName}-${index}.pptx`
      filePath = path.join(filesDir, fileName)
    } catch {
      break
    }
  }
  await pptx.writeFile({ fileName: filePath })
  const stat = await fs.stat(filePath)

  return {
    fileName,
    filePath,
    bytes: stat.size,
    slideCount: summary.length,
    pageSize: size,
    style: deck.style || 'business',
    summary,
  }
}
