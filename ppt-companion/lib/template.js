import JSZip from 'jszip'
import { PNG } from 'pngjs'
import jpeg from 'jpeg-js'

const EMU_PER_CM = 360000

function colorFromScheme(block, key) {
  const match = block.match(new RegExp(`<a:${key}>([\\s\\S]*?)</a:${key}>`))
  if (!match) return ''
  const srgb = match[1].match(/<a:srgbClr[^>]*val="([0-9A-Fa-f]{6})"/)
  const sys = match[1].match(/lastClr="([0-9A-Fa-f]{6})"/)
  const value = srgb?.[1] || sys?.[1] || ''
  return value.toUpperCase()
}

function attr(xml, tag, name) {
  const match = xml.match(new RegExp(`<${tag}[^>]*${name}="([^"]*)"`))
  return match ? match[1] : ''
}

function numAttr(xml, tag, name) {
  const value = Number(attr(xml, tag, name))
  return Number.isFinite(value) ? value : 0
}

function findShape(xml, placeholderType) {
  if (!xml) return null
  const index = xml.indexOf(`type="${placeholderType}"`)
  if (index < 0) return null
  const end = xml.indexOf('</p:sp>', index)
  const shapeXml = xml.slice(Math.max(0, xml.lastIndexOf('<p:sp>', index)), end < 0 ? xml.length : end + 7)
  const off = shapeXml.match(/<a:off[^>]*\/>/)
  const ext = shapeXml.match(/<a:ext[^>]*\/>/)
  const sz = shapeXml.match(/<a:defRPr[^>]*sz="(\d+)"/) || shapeXml.match(/<a:rPr[^>]*sz="(\d+)"/)
  if (!off || !ext) return null
  const w = numAttr(ext[0], 'a:ext', 'cx') / EMU_PER_CM
  const h = numAttr(ext[0], 'a:ext', 'cy') / EMU_PER_CM
  if (w < 1.5 || h < 1) return null
  return {
    x: numAttr(off[0], 'a:off', 'x') / EMU_PER_CM,
    y: numAttr(off[0], 'a:off', 'y') / EMU_PER_CM,
    w,
    h,
    sizePt: sz ? Number(sz[1]) / 100 : 0,
  }
}

function round(value) {
  return Math.round(value * 100) / 100
}

/** 解析 .pptx 的配色、字体与标题/正文版式。失败时抛错，由调用方兜底。 */
export async function parsePptxTemplate(buffer) {
  const zip = await JSZip.loadAsync(buffer)
  const read = async (name) => {
    const file = zip.file(name)
    return file ? file.async('string') : ''
  }
  const theme = await read('ppt/theme/theme1.xml')
  const presentation = await read('ppt/presentation.xml')
  const master = await read('ppt/slideMasters/slideMaster1.xml')
  const layoutNames = Object.keys(zip.files)
    .filter((name) => /^ppt\/slideLayouts\/slideLayout\d+\.xml$/.test(name))
    .sort()
  const layout = layoutNames.length ? await read(layoutNames[0]) : ''
  const firstSlideNames = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/.test(name))
    .sort()
  const firstSlide = firstSlideNames.length ? await read(firstSlideNames[0]) : ''
  const bgMatch = firstSlide.match(/<p:bg>[\s\S]*?<a:srgbClr val="([0-9A-Fa-f]{6})"/)
  const slideBg = bgMatch ? bgMatch[1].toUpperCase() : ''

  const schemeMatch = theme.match(/<a:clrScheme[^>]*>([\s\S]*?)<\/a:clrScheme>/)
  const scheme = schemeMatch ? schemeMatch[1] : ''
  const colors = {}
  for (const key of ['dk1', 'lt1', 'dk2', 'lt2', 'accent1', 'accent2', 'accent3', 'accent4', 'accent5', 'accent6', 'hlink', 'folHlink']) {
    const value = colorFromScheme(scheme, key)
    if (value) colors[key] = value
  }

  const majorBlock = theme.match(/<a:majorFont>([\s\S]*?)<\/a:majorFont>/)
  const minorBlock = theme.match(/<a:minorFont>([\s\S]*?)<\/a:minorFont>/)
  const fontOf = (block, tag) => {
    if (!block) return ''
    const match = block[1].match(new RegExp(`<a:${tag}\\s+typeface="([^"]*)"`))
    return match ? match[1] : ''
  }
  const fonts = {
    major: fontOf(majorBlock, 'latin'),
    minor: fontOf(minorBlock, 'latin'),
    majorEa: fontOf(majorBlock, 'ea'),
    minorEa: fontOf(minorBlock, 'ea'),
  }

  const sldSz = presentation.match(/<p:sldSz[^>]*\/>/)?.[0] || ''
  const widthCm = numAttr(sldSz, 'p:sldSz', 'cx') / EMU_PER_CM
  const heightCm = numAttr(sldSz, 'p:sldSz', 'cy') / EMU_PER_CM

  const titleShape = findShape(layout, 'title') || findShape(master, 'title')
  const bodyShape = findShape(layout, 'body') || findShape(layout, 'obj') || findShape(master, 'body')

  const layoutInfo = {
    title: titleShape
      ? {
          x: round(titleShape.x),
          y: round(titleShape.y),
          w: round(titleShape.w),
          h: round(titleShape.h),
          sizePt: titleShape.sizePt || 0,
        }
      : null,
    body: bodyShape
      ? {
          x: round(bodyShape.x),
          y: round(bodyShape.y),
          w: round(bodyShape.w),
          h: round(bodyShape.h),
        }
      : null,
  }

  return {
    kind: 'pptx',
    name: attr(theme, 'a:theme', 'name') || '',
    slideBg,
    size: widthCm > 0 && heightCm > 0 ? { widthCm: round(widthCm), heightCm: round(heightCm) } : null,
    colors,
    fonts: {
      title: fonts.majorEa || fonts.major || '',
      body: fonts.minorEa || fonts.minor || '',
    },
    fontScheme: fonts,
    layout: layoutInfo,
  }
}

function luminance(hex) {
  const value = String(hex || '').replace('#', '')
  if (value.length !== 6) return 0.5
  const r = parseInt(value.slice(0, 2), 16) / 255
  const g = parseInt(value.slice(2, 4), 16) / 255
  const b = parseInt(value.slice(4, 6), 16) / 255
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function mix(hexA, hexB, ratio) {
  const a = String(hexA || '000000').replace('#', '')
  const b = String(hexB || 'FFFFFF').replace('#', '')
  if (a.length !== 6 || b.length !== 6) return '#FFFFFF'
  const channel = (index) =>
    Math.round(parseInt(a.slice(index, index + 2), 16) * (1 - ratio) + parseInt(b.slice(index, index + 2), 16) * ratio)
  return `#${[0, 2, 4].map((index) => channel(index).toString(16).padStart(2, '0')).join('').toUpperCase()}`
}

/** 把解析结果映射成生成器使用的主题（深浅自动判断）。 */
export function themeFromTemplate(parsed) {
  const colors = (parsed && parsed.colors) || {}
  const bg = (parsed && parsed.slideBg) || colors.lt1 || 'FFFFFF'
  const bgDark = luminance(bg) < 0.42
  const ink = colors.dk1 || colors.dk2 || (bgDark ? 'FFFFFF' : '1B2A41')
  const accent = colors.accent1 || colors.accent2 || '2F6BB0'
  const isLatin = (font) => /^(calibri|arial|times new roman|helvetica|segoe ui|verdana|tahoma|georgia|cambria)$/i.test(String(font || '').trim())
  const fontTitle = isLatin(parsed?.fonts?.title) ? '' : parsed?.fonts?.title
  const fontBody = isLatin(parsed?.fonts?.body) ? '' : parsed?.fonts?.body
  return {
    palette: {
      bg: `#${bg}`,
      ink: `#${ink}`,
      sub: mix(ink, bg, 0.55),
      accent: `#${accent}`,
      soft: mix(accent, bg, 0.85),
    },
    fonts: {
      title: fontTitle || '宋体',
      body: fontBody || '微软雅黑',
      quote: fontTitle || '楷体',
    },
    layout: parsed?.layout || null,
    source: 'template',
  }
}

/** 从图片取主色：取出现频率最高的不透明颜色。 */
export function imagePalette(buffer) {
  const data = Buffer.from(buffer)
  let width = 0
  let height = 0
  let pixels = null
  if (data.length > 8 && data[0] === 0x89 && data[1] === 0x50) {
    const png = PNG.sync.read(data)
    width = png.width
    height = png.height
    pixels = png.data
  } else if (data.length > 3 && data[0] === 0xff && data[1] === 0xd8) {
    const jpg = jpeg.decode(data, { useTArray: true })
    width = jpg.width
    height = jpg.height
    pixels = jpg.data
  } else {
    return { colors: [], width: 0, height: 0 }
  }
  const buckets = new Map()
  const step = Math.max(1, Math.floor(Math.sqrt((width * height) / 12000)))
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const offset = (y * width + x) * 4
      const r = pixels[offset]
      const g = pixels[offset + 1]
      const b = pixels[offset + 2]
      const a = pixels[offset + 3]
      if (a < 200) continue
      if (r > 245 && g > 245 && b > 245) continue
      if (r < 12 && g < 12 && b < 12) continue
      const key = `${r >> 4}-${g >> 4}-${b >> 4}`
      const bucket = buckets.get(key) || { r: 0, g: 0, b: 0, n: 0 }
      bucket.r += r
      bucket.g += g
      bucket.b += b
      bucket.n += 1
      buckets.set(key, bucket)
    }
  }
  const colors = [...buckets.values()]
    .sort((left, right) => right.n - left.n)
    .slice(0, 8)
    .map((bucket) => {
      const hex = (value) => Math.round(value / bucket.n).toString(16).padStart(2, '0').toUpperCase()
      return `#${hex(bucket.r)}${hex(bucket.g)}${hex(bucket.b)}`
    })
  return { colors, width, height }
}

/** 统一入口：根据文件名判断解析方式。 */
export async function analyzeTemplate(name, buffer) {
  const lower = String(name || '').toLowerCase()
  if (lower.endsWith('.pptx')) {
    const parsed = await parsePptxTemplate(buffer)
    return { ...parsed, theme: themeFromTemplate(parsed) }
  }
  const palette = imagePalette(buffer)
  return {
    kind: 'image',
    name,
    colors: palette.colors.reduce((acc, color, index) => {
      acc[`accent${index + 1}`] = color.replace('#', '')
      return acc
    }, {}),
    palette: palette.colors,
    size: { width: palette.width, height: palette.height },
    theme: {
      palette: {
        bg: '#FFFFFF',
        ink: '#1B2A41',
        sub: '#5A6B80',
        accent: palette.colors[0] || '#2F6BB0',
        soft: mix(palette.colors[0] || '#2F6BB0', '#FFFFFF', 0.85),
      },
      fonts: { title: '微软雅黑', body: '微软雅黑', quote: '宋体' },
      layout: null,
      source: 'image',
    },
  }
}
