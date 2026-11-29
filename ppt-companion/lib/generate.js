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
  const theme = deck.theme || null
  const palette = (theme && theme.palette) || PALETTES[deck.style] || PALETTES.business
  const fonts = (theme && theme.fonts) || FONT_SETS[deck.fontSet] || FONT_SETS.modern
  const hex = (value) => String(value || '').replace('#', '').toUpperCase()
  const C = {
    bg: hex(palette.bg),
    ink: hex(palette.ink),
    sub: hex(palette.sub),
    accent: hex(palette.accent),
    soft: hex(palette.soft),
  }
  const fTitle = fonts.title || '微软雅黑'
  const fBody = fonts.body || '微软雅黑'
  const fQuote = fonts.quote || fTitle || '宋体'
  const luminance = (value) => {
    const v = String(value || '').replace('#', '')
    if (v.length !== 6) return 0.5
    const r = parseInt(v.slice(0, 2), 16) / 255
    const g = parseInt(v.slice(2, 4), 16) / 255
    const b = parseInt(v.slice(4, 6), 16) / 255
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const onColor = (value) => (luminance(value) > 0.6 ? '1B2A41' : 'FFFFFF')
  const tplTitle = theme && theme.layout && theme.layout.title ? theme.layout.title : null
  const tplBody = theme && theme.layout && theme.layout.body ? theme.layout.body : null
  const margin = Math.min(1.0, Math.max(0.5, w * 0.07))
  const titleY = Math.max(0.45, h * 0.085)

  const pptx = new PptxGenJS()
  pptx.author = deck.author || 'dsh-PPT-Assistant'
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
    slide.background = { color: C.bg }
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
      color: C.sub,
    })
  }

  const contentArea = (item) => {
    if (tplBody) {
      const x = tplBody.x / CM
      const y = tplBody.y / CM
      return {
        x,
        y,
        w: Math.min(w - x - 0.3, tplBody.w / CM),
        h: Math.min(h - y - 0.55, tplBody.h / CM),
      }
    }
    const y = titleY + (item && item.subtitle ? 1.25 : 1.05)
    return { x: margin, y, w: w - margin * 2, h: h - y - 0.8 }
  }

  const titleBlock = (slide, title, subtitle, sizeOverride) => {
    if (tplTitle) {
      const tx = tplTitle.x / CM
      const ty = tplTitle.y / CM
      const tw = Math.max(2, tplTitle.w / CM)
      const th = Math.max(0.8, tplTitle.h / CM)
      slide.addText(title, {
        x: tx,
        y: ty,
        w: tw,
        h: th,
        fontFace: fTitle,
        fontSize: sizeOverride || tplTitle.sizePt || (portrait ? 22 : 24),
        bold: true,
        color: C.ink,
        valign: 'middle',
        fit: 'shrink',
      })
      if (subtitle) {
        slide.addText(subtitle, {
          x: tx,
          y: ty + th,
          w: tw,
          h: 0.5,
          fontFace: fBody,
          fontSize: 11,
          color: C.sub,
          valign: 'middle',
          fit: 'shrink',
        })
      }
      return
    }
    slide.addShape(pptx.ShapeType.rect, {
      x: margin,
      y: titleY + 0.02,
      w: 0.09,
      h: portrait ? 0.5 : 0.42,
      fill: { color: C.accent },
      line: { color: C.accent, width: 0 },
    })
    slide.addText(title, {
      x: margin + 0.24,
      y: titleY - 0.06,
      w: w - margin * 2 - 0.24,
      h: subtitle ? 0.55 : 0.7,
      fontFace: fTitle,
      fontSize: sizeOverride || (portrait ? 22 : 24),
      bold: true,
      color: C.ink,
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
        color: C.sub,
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
    fill: { color: C.accent },
    line: { color: C.accent, width: 0 },
  })
  cover.addText(coverTitle, {
    x: margin,
    y: h * 0.36,
    w: w - margin * 2,
    h: h * 0.3,
    fontFace: fTitle,
    fontSize: titleSize,
    bold: true,
    color: C.ink,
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
      color: C.sub,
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
    color: C.sub,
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
        color: C.soft,
      })
      slide.addText(item.title || '', {
        x: margin,
        y: h * 0.46,
        w: w - margin * 2,
        h: 1.2,
        fontFace: fTitle,
        fontSize: portrait ? 26 : 30,
        bold: true,
        color: C.ink,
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
          color: C.sub,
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
        color: C.accent,
      })
      slide.addText(item.quote || item.subtitle || item.title || '', {
        x: margin + 0.3,
        y: h * 0.3,
        w: w - margin * 2 - 0.6,
        h: h * 0.4,
        fontFace: fQuote,
        fontSize: portrait ? 22 : 26,
        color: C.ink,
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
          color: C.sub,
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
          fill: { color: C.soft },
          line: { color: C.soft, width: 0 },
        })
        slide.addText(String(stat.value ?? ''), {
          x: x + 0.16,
          y: y + 0.16,
          w: cellW - 0.5,
          h: cellH * 0.52,
          fontFace: fBody,
          fontSize: 30,
          bold: true,
          color: C.accent,
          fit: 'shrink',
        })
        slide.addText(String(stat.label ?? ''), {
          x: x + 0.16,
          y: y + cellH * 0.62,
          w: cellW - 0.5,
          h: cellH * 0.28,
          fontFace: fBody,
          fontSize: 11,
          color: C.sub,
          fit: 'shrink',
        })
      })
    } else if (kind === 'closing') {
      slide.addText(item.title || '谢谢', {
        x: margin,
        y: h * 0.36,
        w: w - margin * 2,
        h: 1,
        fontFace: fTitle,
        fontSize: 40,
        bold: true,
        color: C.ink,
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
          color: C.sub,
          fit: 'shrink',
        })
      }
      slide.addShape(pptx.ShapeType.rect, {
        x: margin,
        y: h * 0.74,
        w: 0.9,
        h: 0.06,
        fill: { color: C.accent },
        line: { color: C.accent, width: 0 },
      })
      if (deck.author) {
        slide.addText(deck.author, {
          x: margin,
          y: h - 0.95,
          w: w - margin * 2,
          h: 0.3,
          fontFace: fBody,
          fontSize: 10,
          color: C.sub,
        })
      }
    } else if (kind === 'practice') {
      titleBlock(slide, item.title || '随堂练习', item.subtitle)
      const area = contentArea(item)
      const questions = (item.bullets || []).map((text) => String(text)).filter((text) => text.trim())
      const answers = item.body || item.answers || ''
      const listHeight = answers ? area.h * 0.6 : area.h
      const rowHeight = listHeight / Math.max(questions.length, 1)
      questions.forEach((question, questionIndex) => {
        slide.addText(
          [
            { text: `${questionIndex + 1}. `, options: { bold: true, color: C.accent } },
            { text: question, options: { color: C.ink } },
          ],
          {
            x: area.x,
            y: area.y + questionIndex * rowHeight,
            w: area.w,
            h: rowHeight,
            fontFace: fBody,
            fontSize: questions.length > 4 ? 14 : 16,
            valign: 'middle',
            fit: 'shrink',
            lineSpacingMultiple: 1.2,
          },
        )
      })
      if (answers) {
        slide.addShape(pptx.ShapeType.rect, {
          x: area.x,
          y: area.y + listHeight + 0.08,
          w: area.w,
          h: Math.max(0.6, area.h - listHeight - 0.08),
          fill: { color: C.soft },
          line: { color: C.soft, width: 0 },
        })
        slide.addText(`参考答案：${answers}`, {
          x: area.x + 0.15,
          y: area.y + listHeight + 0.16,
          w: area.w - 0.3,
          h: Math.max(0.4, area.h - listHeight - 0.24),
          fontFace: fBody,
          fontSize: 12,
          color: C.ink,
          valign: 'top',
          fit: 'shrink',
          lineSpacingMultiple: 1.2,
        })
      }
    } else if (kind === 'card') {
      titleBlock(slide, item.title || '', item.subtitle)
      const area = contentArea(item)
      const cards = (Array.isArray(item.cards) && item.cards.length
        ? item.cards
        : (item.bullets || []).map((text) => {
            const parts = splitBullet(text)
            return { title: parts?.label || '', text: parts?.body || String(text) }
          })
      ).slice(0, 4)
      const columns = cards.length <= 1 ? 1 : 2
      const rows = Math.ceil(cards.length / columns) || 1
      const cellW = area.w / columns
      const cellH = area.h / rows
      cards.forEach((card, cardIndex) => {
        const x = area.x + (cardIndex % columns) * cellW
        const y = area.y + Math.floor(cardIndex / columns) * cellH
        slide.addShape(pptx.ShapeType.rect, {
          x: x + 0.05,
          y: y + 0.05,
          w: cellW - 0.2,
          h: cellH - 0.2,
          fill: { color: C.soft },
          line: { color: C.soft, width: 0 },
        })
        slide.addShape(pptx.ShapeType.rect, {
          x: x + 0.05,
          y: y + 0.05,
          w: 0.06,
          h: Math.min(0.7, cellH - 0.3),
          fill: { color: C.accent },
          line: { color: C.accent, width: 0 },
        })
        slide.addText(String(card.title || ''), {
          x: x + 0.22,
          y: y + 0.12,
          w: cellW - 0.45,
          h: 0.4,
          fontFace: fTitle,
          fontSize: 13,
          bold: true,
          color: C.accent,
          fit: 'shrink',
        })
        slide.addText(String(card.text || ''), {
          x: x + 0.22,
          y: y + 0.52,
          w: cellW - 0.45,
          h: cellH - 0.7,
          fontFace: fBody,
          fontSize: 11,
          color: C.ink,
          valign: 'top',
          fit: 'shrink',
          lineSpacingMultiple: 1.25,
        })
      })
    } else if (kind === 'timeline') {
      titleBlock(slide, item.title || '时间轴', item.subtitle)
      const area = contentArea(item)
      const entries = (Array.isArray(item.items) ? item.items : (item.bullets || []).map((text) => ({ text }))).slice(0, 6)
      const labelW = Math.min(2.2, area.w * 0.22)
      const lineX = area.x + labelW + 0.15
      const textX = lineX + 0.35
      const textW = area.x + area.w - textX
      slide.addShape(pptx.ShapeType.line, {
        x: lineX,
        y: area.y + 0.15,
        w: 0,
        h: Math.max(0.4, area.h - 0.3),
        line: { color: C.soft, width: 2 },
      })
      entries.forEach((entry, entryIndex) => {
        const rowHeight = area.h / Math.max(entries.length, 1)
        const centerY = area.y + entryIndex * rowHeight + rowHeight / 2
        slide.addShape(pptx.ShapeType.ellipse, {
          x: lineX - 0.09,
          y: centerY - 0.09,
          w: 0.18,
          h: 0.18,
          fill: { color: C.accent },
          line: { color: C.accent, width: 0 },
        })
        slide.addText(String(entry.label || entry.time || ''), {
          x: area.x,
          y: centerY - 0.24,
          w: labelW,
          h: 0.48,
          align: 'right',
          fontFace: fBody,
          fontSize: 12,
          bold: true,
          color: C.accent,
          valign: 'middle',
          fit: 'shrink',
        })
        slide.addText(String(entry.text || entry.desc || ''), {
          x: textX,
          y: centerY - rowHeight / 2 + 0.05,
          w: Math.max(1.5, textW),
          h: rowHeight - 0.1,
          fontFace: fBody,
          fontSize: 11,
          color: C.ink,
          valign: 'middle',
          fit: 'shrink',
          lineSpacingMultiple: 1.15,
        })
      })
    } else if (kind === 'process') {
      titleBlock(slide, item.title || '流程', item.subtitle)
      const area = contentArea(item)
      const steps = (Array.isArray(item.steps) && item.steps.length ? item.steps : item.bullets || []).slice(0, 5)
      const gap = 0.22
      const cellW = (area.w - gap * Math.max(steps.length - 1, 0)) / Math.max(steps.length, 1)
      steps.forEach((step, stepIndex) => {
        const x = area.x + stepIndex * (cellW + gap)
        slide.addShape(pptx.ShapeType.rect, {
          x,
          y: area.y + 0.35,
          w: cellW,
          h: Math.max(1.2, area.h - 0.55),
          fill: { color: C.soft },
          line: { color: C.soft, width: 0 },
        })
        slide.addShape(pptx.ShapeType.ellipse, {
          x: x + 0.12,
          y: area.y + 0.1,
          w: 0.46,
          h: 0.46,
          fill: { color: C.accent },
          line: { color: C.accent, width: 0 },
        })
        slide.addText(String(stepIndex + 1), {
          x: x + 0.12,
          y: area.y + 0.1,
          w: 0.46,
          h: 0.46,
          align: 'center',
          valign: 'middle',
          fontFace: fBody,
          fontSize: 13,
          bold: true,
          color: onColor(C.accent),
        })
        slide.addText(String(step), {
          x: x + 0.14,
          y: area.y + 0.72,
          w: cellW - 0.28,
          h: Math.max(0.6, area.h - 1.05),
          fontFace: fBody,
          fontSize: 12,
          color: C.ink,
          valign: 'top',
          fit: 'shrink',
          lineSpacingMultiple: 1.25,
        })
      })
    } else if (kind === 'compare') {
      titleBlock(slide, item.title || '对比', item.subtitle)
      const area = contentArea(item)
      const columnW = (area.w - 0.3) / 2
      const columns = [
        { data: item.left || {}, x: area.x },
        { data: item.right || {}, x: area.x + columnW + 0.3 },
      ]
      columns.forEach((column) => {
        const data = column.data || {}
        slide.addShape(pptx.ShapeType.rect, {
          x: column.x,
          y: area.y,
          w: columnW,
          h: 0.5,
          fill: { color: C.accent },
          line: { color: C.accent, width: 0 },
        })
        slide.addText(String(data.title || ''), {
          x: column.x + 0.12,
          y: area.y,
          w: columnW - 0.24,
          h: 0.5,
          fontFace: fTitle,
          fontSize: 14,
          bold: true,
          color: onColor(C.accent),
          valign: 'middle',
          fit: 'shrink',
        })
        slide.addShape(pptx.ShapeType.rect, {
          x: column.x,
          y: area.y + 0.5,
          w: columnW,
          h: Math.max(0.8, area.h - 0.5),
          fill: { color: C.soft },
          line: { color: C.soft, width: 0 },
        })
        const lines = (data.bullets || []).map((text) => String(text))
        const rowHeight = Math.max(0.4, (area.h - 0.9) / Math.max(lines.length, 1))
        lines.forEach((line, lineIndex) => {
          slide.addText(`• ${line}`, {
            x: column.x + 0.14,
            y: area.y + 0.62 + lineIndex * rowHeight,
            w: columnW - 0.28,
            h: rowHeight,
            fontFace: fBody,
            fontSize: 12,
            color: C.ink,
            valign: 'middle',
            fit: 'shrink',
          })
        })
      })
    } else if (kind === 'table') {
      titleBlock(slide, item.title || '', item.subtitle)
      const area = contentArea(item)
      const table = item.table || {}
      const headers = (table.headers || []).map((text) => String(text))
      const rows = (table.rows || []).map((row) => (Array.isArray(row) ? row.map((cell) => String(cell)) : [String(row)]))
      const data = [headers, ...rows].filter((row) => row.length).map((row, rowIndex) =>
        row.map((cell) => ({
          text: cell,
          options: {
            fontFace: fBody,
            fontSize: rows.length > 6 ? 10 : 12,
            color: rowIndex === 0 ? onColor(C.accent) : C.ink,
            bold: rowIndex === 0,
            fill: { color: rowIndex === 0 ? C.accent : rowIndex % 2 ? C.soft : C.bg },
            align: 'left',
            valign: 'middle',
          },
        })),
      )
      if (data.length) {
        slide.addTable(data, {
          x: area.x,
          y: area.y,
          w: area.w,
          border: { type: 'solid', color: C.soft, pt: 1 },
          autoPage: false,
        })
      }
    } else if (kind === 'chart') {
      titleBlock(slide, item.title || '', item.subtitle)
      const area = contentArea(item)
      const chart = item.chart || {}
      const labels = (chart.categories || []).map((text) => String(text))
      const rawSeries = Array.isArray(chart.series) && chart.series.length
        ? chart.series
        : [{ name: item.title || '数据', values: chart.values || [] }]
      const series = rawSeries.map((entry) => ({
        name: String(entry.name || '数据'),
        labels,
        values: (entry.values || []).map((value) => {
          const number = Number(value)
          return Number.isFinite(number) ? number : 0
        }),
      }))
      const typeMap = {
        bar: pptx.ChartType.bar,
        barH: pptx.ChartType.bar,
        line: pptx.ChartType.line,
        pie: pptx.ChartType.pie,
        doughnut: pptx.ChartType.doughnut,
      }
      const chartType = typeMap[chart.type] || pptx.ChartType.bar
      slide.addChart(chartType, series, {
        x: area.x,
        y: area.y,
        w: area.w,
        h: area.h,
        barDir: chart.type === 'barH' ? 'bar' : 'col',
        showLegend: series.length > 1,
        legendPos: 'b',
        showTitle: false,
        catAxisLabelFontSize: 10,
        valAxisLabelFontSize: 10,
        dataLabelFontSize: 10,
        chartColors: [C.accent, C.sub, C.ink, C.soft],
      })
    } else {
      titleBlock(slide, item.title || '', item.subtitle)
      const bullets = Array.isArray(item.bullets)
        ? item.bullets.map((text) => String(text)).filter((text) => text.trim())
        : []
      const top = tplBody ? tplBody.y / CM : titleY + (item.subtitle ? 1.25 : 1.05)
      const bodyX = tplBody ? tplBody.x / CM : margin
      const bodyW = tplBody ? Math.min(w - bodyX - 0.3, tplBody.w / CM) : w - margin * 2
      const area = tplBody ? Math.min(h - top - 0.6, tplBody.h / CM) : h - top - 0.8
      if (bullets.length) {
        const sizeFont = autoFontSize(bullets, area)
        const runs = []
        for (const text of bullets) {
          const parts = bulletRuns(text, {
            fontFace: fBody,
            fontSize: sizeFont,
            color: C.ink,
            breakLine: true,
          })
          if (!parts) continue
          runs.push([
            { text: '•  ', options: { ...parts[0].options, bold: false, color: C.accent } },
            ...parts.map((run, runIndex) => ({
              text: run.text,
              options: { ...run.options, breakLine: runIndex === parts.length - 1 },
            })),
          ])
        }
        const flat = runs.flat()
        if (flat.length) {
          slide.addText(flat, {
            x: bodyX,
            y: top,
            w: bodyW,
            h: area,
            fontFace: fBody,
            fontSize: sizeFont,
            color: C.ink,
            valign: 'top',
            fit: 'shrink',
            paraSpaceAfter: sizeFont * 0.45,
            lineSpacingMultiple: 1.15,
          })
        }
      } else if (item.body) {
        slide.addText(String(item.body), {
          x: bodyX,
          y: top,
          w: bodyW,
          h: area,
          fontFace: fBody,
          fontSize: 16,
          color: C.ink,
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
