import fs from 'node:fs'
import fsp from 'node:fs/promises'
import path from 'node:path'
import { buildPrompt } from './prompt.js'
import { analyzeTemplate } from './template.js'
import { importDeck, reviseDeck } from './deck.js'
import { APP_VERSION, UPDATE_SOURCE } from './version.js'

const PREFIX = '/api/ppt-companion'
const MAX_BODY = 20 * 1024 * 1024

const MIME = {
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(body)
}

async function readJson(req) {
  let size = 0
  const chunks = []
  for await (const chunk of req) {
    size += chunk.length
    if (size > MAX_BODY) throw Object.assign(new Error('请求体过大'), { status: 413 })
    chunks.push(chunk)
  }
  if (!size) return {}
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    throw Object.assign(new Error('请求体不是合法 JSON'), { status: 400 })
  }
}

function decodeSegment(value) {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

async function sendFile(res, dir, rawName, { download }) {
  const name = path.basename(decodeSegment(rawName || ''))
  if (!/^[^/\\\0]+\.(pptx|png|jpe?g|webp|gif)$/i.test(name)) {
    sendJson(res, 400, { ok: false, error: { message: '文件名不合法' } })
    return
  }
  const filePath = path.resolve(dir, name)
  if (path.dirname(filePath) !== path.resolve(dir)) {
    sendJson(res, 400, { ok: false, error: { message: '文件名不合法' } })
    return
  }
  try {
    const stat = await fsp.stat(filePath)
    if (!stat.isFile()) throw new Error('not a file')
    res.statusCode = 200
    res.setHeader('content-type', MIME[path.extname(name).toLowerCase()] || 'application/octet-stream')
    res.setHeader('content-length', String(stat.size))
    res.setHeader('cache-control', 'no-store')
    if (download) {
      res.setHeader(
        'content-disposition',
        `attachment; filename="${encodeURIComponent(name)}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      )
    }
    const stream = fs.createReadStream(filePath)
    stream.on('error', () => {
      if (!res.headersSent) sendJson(res, 500, { ok: false, error: { message: '读取文件失败' } })
      else res.destroy()
    })
    stream.pipe(res)
  } catch {
    sendJson(res, 404, { ok: false, error: { message: '文件不存在或已被清理' } })
  }
}

function parseVersion(text) {
  const match = String(text || '').match(/v?(\d+)(?:\.(\d+))?(?:\.(\d+))?/i)
  if (!match) return null
  return [Number(match[1]), Number(match[2] || 0), Number(match[3] || 0)]
}

function compareVersions(left, right) {
  const a = parseVersion(left)
  const b = parseVersion(right)
  if (!a || !b) return null
  for (let index = 0; index < 3; index += 1) {
    if (a[index] !== b[index]) return a[index] > b[index] ? 1 : -1
  }
  return 0
}

async function checkUpdate(store, inputUrl) {
  const provided = inputUrl !== undefined && inputUrl !== null
  const url = String(
    (provided ? inputUrl : UPDATE_SOURCE || store.read().preferences.updateUrl) || '',
  ).trim()
  if (!url) {
    const error = new Error('还没有配置更新地址，把发布地址填进来再试')
    error.status = 400
    throw error
  }
  if (!/^https?:\/\//i.test(url)) {
    const error = new Error('更新地址必须以 http(s):// 开头')
    error.status = 400
    throw error
  }
  // GitHub 仓库主页自动换成 Releases API，省得手写 API 地址
  let target = url
  const repo = url.match(/^https?:\/\/github\.com\/([^/]+)\/([^/?#]+)\/?$/i)
  if (repo) target = `https://api.github.com/repos/${repo[1]}/${repo[2]}/releases/latest`

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  let payload = {}
  try {
    const response = await fetch(target, {
      signal: controller.signal,
      headers: {
        accept: 'application/vnd.github+json, application/json, text/plain',
        'user-agent': 'dsh-ppt-assistant',
      },
    })
    if (!response.ok) {
      if (response.status === 404) {
        const error = new Error('仓库还没有发布版本，发布第一个 Release 后再检查')
        error.status = 404
        throw error
      }
      if (response.status === 403 || response.status === 429) {
        const error = new Error('GitHub 接口被限流了，过几分钟再试')
        error.status = 429
        throw error
      }
      const error = new Error(`更新源返回 ${response.status}`)
      error.status = 502
      throw error
    }
    const text = await response.text()
    try {
      payload = JSON.parse(text)
    } catch {
      payload = { version: text.trim() }
    }
  } catch (error) {
    if (error.name === 'AbortError') {
      const timeout = new Error('更新源超时，稍后再试')
      timeout.status = 504
      throw timeout
    }
    throw error.status ? error : Object.assign(new Error(error.message || '连不上更新源'), { status: 502 })
  } finally {
    clearTimeout(timer)
  }
  const latestRaw = String(payload.version || payload.latest || payload.tag_name || '').trim()
  const latest = parseVersion(latestRaw) ? latestRaw.replace(/^v/i, '') : ''
  const comparison = latest ? compareVersions(latest, APP_VERSION) : null
  const notes =
    typeof payload.notes === 'string'
      ? payload.notes
      : typeof payload.body === 'string'
        ? payload.body
        : ''
  const assets = Array.isArray(payload.assets) ? payload.assets : []
  const zipAsset =
    assets.find((item) => typeof item?.name === 'string' && /\.zip$/i.test(item.name)) || assets[0] || null
  const downloadUrl =
    (zipAsset && typeof zipAsset.browser_download_url === 'string' && zipAsset.browser_download_url) ||
    (typeof payload.downloadUrl === 'string' ? payload.downloadUrl : '') ||
    (typeof payload.html_url === 'string' ? payload.html_url : '')
  return {
    current: APP_VERSION,
    latest: latest || '',
    hasUpdate: comparison === 1,
    downloadUrl,
    assetName: zipAsset && typeof zipAsset.name === 'string' ? zipAsset.name : '',
    assetSize: zipAsset && Number.isFinite(Number(zipAsset.size)) ? Number(zipAsset.size) : 0,
    publishedAt: typeof payload.published_at === 'string' ? payload.published_at : '',
    prerelease: payload.prerelease === true,
    notes: notes.slice(0, 6000),
    source: url,
  }
}

export function createHandler(store, filesDir) {
  return async function handler(req, res) {
    try {
      await store.ready
      const url = new URL(req.url || '/', 'http://127.0.0.1')
      let route = url.pathname
      if (route.startsWith(PREFIX)) route = route.slice(PREFIX.length)
      if (!route) route = '/'
      const method = (req.method || 'GET').toUpperCase()
      const segments = route.split('/').filter(Boolean)

      if (method === 'GET' && route === '/state') {
        sendJson(res, 200, { ok: true, data: store.snapshot() })
        return
      }
      if (method === 'GET' && route === '/prompt') {
        sendJson(res, 200, { ok: true, data: { text: buildPrompt(store.read()) } })
        return
      }
      if (method === 'GET' && segments[0] === 'files') {
        await sendFile(res, filesDir, segments.slice(1).join('/'), { download: true })
        return
      }
      if (method === 'GET' && segments[0] === 'uploads') {
        await sendFile(res, store.uploadsDir, segments.slice(1).join('/'), { download: false })
        return
      }
      if (method === 'GET' && segments[0] === 'deck') {
        sendJson(res, 200, { ok: true, data: { deck: store.read().deck || null } })
        return
      }
      if (method === 'GET' && segments[0] === 'templates') {
        const files = await fsp.readdir(store.uploadsDir).catch(() => [])
        const items = []
        for (const name of files) {
          if (!/\.(pptx|png|jpg|jpeg|webp)$/i.test(name)) continue
          const stat = await fsp.stat(path.join(store.uploadsDir, name)).catch(() => null)
          if (!stat || !stat.isFile()) continue
          items.push({
            name,
            label: name.replace(/^[0-9a-f-]{36}-/i, ''),
            size: stat.size,
            type: /\.pptx$/i.test(name) ? 'pptx' : 'image',
          })
        }
        sendJson(res, 200, { ok: true, data: { items } })
        return
      }
      if (method !== 'POST') {
        sendJson(res, 404, { ok: false, error: { message: '接口不存在' } })
        return
      }

      const body = await readJson(req)

      if (segments[0] === 'deck' && segments[1] === 'revise') {
        const deck = store.read().deck
        const { slides, result, op, index } = await reviseDeck(deck, body || {}, filesDir)
        // 面板修订也要刷新工作区副本，否则用户打开的还是旧文件
        let workspaceFile = deck.workspaceFile || ''
        if (workspaceFile) {
          try {
            workspaceFile = path.join(path.dirname(workspaceFile), result.fileName)
            await fsp.copyFile(result.filePath, workspaceFile)
          } catch {
            workspaceFile = ''
          }
        }
        await store.setDeck({
          ...deck,
          slides,
          fileName: result.fileName,
          filePath: result.filePath,
          workspaceFile,
          updatedAt: Date.now(),
          revision: (Number(deck.revision) || 1) + 1,
        })
        sendJson(res, 200, {
          ok: true,
          data: {
            op,
            index,
            fileName: result.fileName,
            slideCount: result.slideCount,
            downloadUrl: `/api/ppt-companion/files/${encodeURIComponent(result.fileName)}`,
            state: store.snapshot(),
          },
        })
        return
      }
      if (segments[0] === 'deck' && segments[1] === 'import') {
        const name = String(body.name || '').trim()
        if (!name || !/\.pptx$/i.test(name)) throw Object.assign(new Error('请选择一个 .pptx 文件'), { status: 400 })
        const { result } = await importDeck(store, filesDir, name)
        sendJson(res, 200, {
          ok: true,
          data: {
            fileName: result.fileName,
            slideCount: result.slideCount,
            downloadUrl: `/api/ppt-companion/files/${encodeURIComponent(result.fileName)}`,
            state: store.snapshot(),
          },
        })
        return
      }
      if (segments[0] === 'deck' && segments[1] === 'clear') {
        await store.clearDeck()
        sendJson(res, 200, { ok: true, data: store.snapshot() })
        return
      }
      if (segments[0] === 'templates' && segments[1] === 'analyze') {
        const name = String(body.name || '').trim()
        if (!name || !/\.(pptx|png|jpg|jpeg|webp)$/i.test(name)) throw Object.assign(new Error('模板文件名无效'), { status: 400 })
        const buffer = await fsp.readFile(path.join(store.uploadsDir, name)).catch(() => null)
        if (!buffer) throw Object.assign(new Error('模板文件不存在，先上传'), { status: 404 })
        const analysis = await analyzeTemplate(name, buffer)
        sendJson(res, 200, { ok: true, data: analysis })
        return
      }
      if (segments[0] === 'update' && segments[1] === 'check') {
        const result = await checkUpdate(store, body.url)
        sendJson(res, 200, { ok: true, data: result })
        return
      }
      if (segments[0] === 'persona' && segments[1] === 'avatar') {
        const avatar = await store.updateAvatar(body.avatar || body)
        sendJson(res, 200, { ok: true, data: { avatar, state: store.snapshot() } })
        return
      }
      if (segments[0] === 'persona' && segments.length === 1) {
        const persona = await store.createPersona(body)
        sendJson(res, 200, { ok: true, data: { persona, state: store.snapshot() } })
        return
      }
      if (segments[0] === 'preferences' && segments.length === 1) {
        await store.updatePreferences(body.patch || body || {})
        sendJson(res, 200, { ok: true, data: store.snapshot() })
        return
      }
      if (segments[0] === 'uploads' && segments.length === 1) {
        const saved = await store.saveUpload(body)
        sendJson(res, 200, { ok: true, data: saved })
        return
      }
      if (segments[0] === 'memories' && segments.length === 1) {
        const memory = await store.addMemory(body)
        sendJson(res, 200, { ok: true, data: { memory, state: store.snapshot() } })
        return
      }
      if (segments[0] === 'memories' && segments.length === 2) {
        const memory = await store.updateMemory(segments[1], body)
        sendJson(res, 200, { ok: true, data: { memory, state: store.snapshot() } })
        return
      }
      if (segments[0] === 'memories' && segments[2] === 'delete') {
        await store.removeMemory(segments[1])
        sendJson(res, 200, { ok: true, data: store.snapshot() })
        return
      }
      if (segments[0] === 'proposals' && segments[2] === 'confirm') {
        const result = await store.confirmProposal(segments[1])
        sendJson(res, 200, { ok: true, data: { result, state: store.snapshot() } })
        return
      }
      if (segments[0] === 'proposals' && segments[2] === 'dismiss') {
        await store.dismissProposal(segments[1])
        sendJson(res, 200, { ok: true, data: store.snapshot() })
        return
      }
      if (segments[0] === 'reset' && segments.length === 1) {
        await store.resetPersona(body.name)
        await store.purgeUploads()
        sendJson(res, 200, { ok: true, data: store.snapshot() })
        return
      }

      sendJson(res, 404, { ok: false, error: { message: '接口不存在' } })
    } catch (error) {
      const status = Number(error?.status) || 400
      sendJson(res, status, {
        ok: false,
        error: { message: error?.message || '操作失败', code: error?.code },
      })
    }
  }
}

export function registerRoutes(ctx, store, filesDir) {
  const handler = createHandler(store, filesDir)
  return ctx.webServer.register({
    kind: 'prefix',
    path: PREFIX,
    auth: 'required',
    handler,
  })
}
