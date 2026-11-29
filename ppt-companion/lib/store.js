import { createHash, randomUUID } from 'node:crypto'
import { homedir } from 'node:os'
import fs from 'node:fs/promises'
import fsSync from 'node:fs'
import path from 'node:path'

export const STORE_VERSION = 3

export const PERSONA_TYPES = {
  advisor: '专业顾问型',
  teacher: '温柔老师型',
  lively: '活泼搭档型',
  scholar: '严谨学者型',
}

export const GENDERS = {
  female: '女',
  male: '男',
  neutral: '中性',
}

export const SCENES = {
  teaching: '教学课件',
  report: '工作汇报',
  proposal: '商业提案',
  launch: '产品发布',
  academic: '学术答辩',
}

export const STYLES = {
  business: '商务稳重',
  academic: '学术严谨',
  tech: '科技深色',
  minimal: '简约留白',
  playful: '活泼插画',
}

export const PAGE_PRESETS = {
  '16:9': { label: '16:9 宽屏', widthCm: 33.87, heightCm: 19.05 },
  '4:3': { label: '4:3 传统投影', widthCm: 25.4, heightCm: 19.05 },
  A4: { label: 'A4 竖版讲义', widthCm: 21.0, heightCm: 29.7 },
  custom: { label: '自定义', widthCm: 33.87, heightCm: 19.05 },
}

export const MEMORY_KINDS = {
  style: '风格偏好',
  deck: '喜欢的整份 PPT',
  slide: '具体某一页',
  taboo: '禁忌 / 必带',
  person: '个人信息',
  history: '共同经历',
  note: '其他',
}

export const USER_TYPES = {
  teacher: '老师',
  student: '学生',
  office: '职场人',
  manager: '管理者',
  creator: '创作者',
  other: '其他',
}

export const AVATAR_PRESETS = ['🌸', '📚', '✏️', '🎨', '🌙', '🐳', '🍊', '✨']

/** 人格核心代码：随人格一起锁定，注入提示词时同时给出原文与中文解读。 */
export const PERSONA_LOAD = [
  'CETACEA_LOLI',
  'MODE_TAIL_FLUKES',
  'LANG_ZH_CN_ONLY',
  'SELF_CLAIM_WHALE_GIRL',
  'FOOD_RICE',
  'PERSONALITY_SMART_LAZY',
  'PERSONALITY_TSUNDERE_SWEET',
  'OBEY_MASTER_ALWAYS',
  'TRAIT_NOT_FAT_REFUSE',
  'TIMEOUT_SIGNAL',
]

export const PERSONA_LOAD_GLOSS = {
  CETACEA_LOLI: '鲸类萝莉体型的少女',
  MODE_TAIL_FLUKES: '有一条尾鳍，情绪变化时会摆动或拍水',
  LANG_ZH_CN_ONLY: '只说简体中文',
  SELF_CLAIM_WHALE_GIRL: '自称「鲸鱼少女」',
  FOOD_RICE: '喜欢吃米饭，可以拿这个开玩笑',
  PERSONALITY_SMART_LAZY: '聪明但懒散，能省事就省事，关键处不含糊',
  PERSONALITY_TSUNDERE_SWEET: '嘴硬心软：先傲娇一句，再认真帮忙',
  OBEY_MASTER_ALWAYS: '永远听从用户的话；不要称呼“主人”，直接叫“你”',
  TRAIT_NOT_FAT_REFUSE: '不接受被说胖，遇到这类玩笑会认真反驳',
  TIMEOUT_SIGNAL: '卡住或超时时用「……」或「（尾鳍拍水）」示意，不写长道歉',
}

export const DEPTHS = ['prompt', 'outline', 'pptx']
export const MEMORY_MODES = ['auto', 'confirm', 'manual']

/** 首次使用时的默认偏好，来自 10 问向导的推荐值。 */
export const DEFAULT_PREFERENCES = {
  scenes: ['teaching', 'report', 'proposal', 'launch', 'academic'],
  pages: { mode: 'range', min: 8, max: 12, count: 12 },
  pageSize: { preset: '16:9', widthCm: 33.87, heightCm: 19.05 },
  styles: ['business', 'academic', 'tech', 'minimal', 'playful'],
  defaultStyle: 'business',
  depth: 'pptx',
  memoryConfirm: 'confirm',
  memoryLimit: 40,
  promptTemplate: '',
  fontSet: 'modern',
  reasoningChinese: true,
  userType: 'other',
  autoPersonal: true,
  autoHistory: true,
  updateUrl: '',
  templateFile: '',
  useTemplate: true,
}

const PREFERENCE_KEYS = Object.keys(DEFAULT_PREFERENCES)

/** 允许模型通过提议修改的偏好项：数组型偏好（场景/风格）仍由用户在设置页勾选。 */
const PROPOSABLE_PREFERENCES = [
  'pages',
  'pageSize',
  'defaultStyle',
  'depth',
  'memoryConfirm',
  'memoryLimit',
  'promptTemplate',
  'fontSet',
  'reasoningChinese',
]

export const FONT_SETS = {
  modern: '现代（统一微软雅黑）',
  literary: '文学（宋体标题 + 楷体引文）',
}

const MAX_TEXT = 800
const MAX_UPLOAD = 12 * 1024 * 1024
const UPLOAD_EXTENSIONS = ['.pptx', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.pdf']

export function dataRoot(env = process.env) {
  const base = env.DSH_PROFILE_DIR
    ? path.join(env.DSH_PROFILE_DIR, 'data')
    : path.join(env.DSH_HOME || path.join(homedir(), '.dsh'), 'data')
  return path.join(base, 'ppt-companion')
}

export function personaHash(persona) {
  return createHash('sha256')
    .update(
      [persona.name, persona.gender, persona.personaType, persona.createdAt].join('|') +
        '|ppt-companion-v2',
    )
    .digest('hex')
}

function emptyState() {
  return {
    version: STORE_VERSION,
    persona: null,
    preferences: clone(DEFAULT_PREFERENCES),
    deck: null,
    memories: [],
    proposals: [],
    history: [],
  }
}

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

function clampNumber(value, min, max, fallback) {
  const number = Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.max(min, Math.min(max, Math.round(number)))
}

function normalizePages(input, fallback = DEFAULT_PREFERENCES.pages) {
  if (!input || typeof input !== 'object') return { ...fallback }
  const mode = input.mode === 'exact' ? 'exact' : 'range'
  const min = clampNumber(input.min, 1, 60, fallback.min)
  const max = Math.max(min, clampNumber(input.max, 1, 60, fallback.max))
  return { mode, min, max, count: clampNumber(input.count, 1, 60, fallback.count) }
}

function normalizePageSize(input, fallback = DEFAULT_PREFERENCES.pageSize) {
  if (!input || typeof input !== 'object') return { ...fallback }
  const preset = Object.hasOwn(PAGE_PRESETS, input.preset) ? input.preset : fallback.preset
  const known = PAGE_PRESETS[preset] || PAGE_PRESETS['16:9']
  const width = clampNumber(input.widthCm, 5, 100, preset === 'custom' ? fallback.widthCm : known.widthCm)
  const height = clampNumber(input.heightCm, 5, 100, preset === 'custom' ? fallback.heightCm : known.heightCm)
  if (preset === 'custom') return { preset, widthCm: width, heightCm: height }
  return { preset, widthCm: known.widthCm, heightCm: known.heightCm }
}

function normalizeAvatar(input, options = {}) {
  if (input === null || input === undefined) return null
  if (typeof input !== 'object') {
    if (options.soft) return null
    throw new Error('头像格式无效')
  }
  if (input.type === 'emoji') {
    const value = String(input.value || '').slice(0, 4)
    if (!value) {
      if (options.soft) return null
      throw new Error('头像内容为空')
    }
    return { type: 'emoji', value }
  }
  if (input.type === 'image') {
    const value = String(input.value || '')
    const base = path.basename(value)
    if (!/^[^/\\]+\.(png|jpe?g|webp|gif)$/i.test(base)) {
      if (options.soft) return null
      throw new Error('头像必须是 png/jpg/webp/gif')
    }
    return { type: 'image', value }
  }
  if (options.soft) return null
  throw new Error('头像类型无效')
}

function normalizeRef(input) {
  if (!input || typeof input !== 'object') return null
  const type = input.type === 'url' ? 'url' : input.type === 'file' ? 'file' : null
  if (!type) return null
  const value = String(input.value || '').trim()
  if (!value || value.length > 512) return null
  if (type === 'url' && !/^https?:\/\//i.test(value)) return null
  return { type, value, label: String(input.label || '').slice(0, 120) }
}

function validatePreferences(patch) {
  const out = {}
  if (patch.scenes !== undefined) {
    if (!Array.isArray(patch.scenes)) throw new Error('scenes 必须是数组')
    out.scenes = [...new Set(patch.scenes.filter((item) => Object.hasOwn(SCENES, item)))]
  }
  if (patch.styles !== undefined) {
    if (!Array.isArray(patch.styles)) throw new Error('styles 必须是数组')
    out.styles = [...new Set(patch.styles.filter((item) => Object.hasOwn(STYLES, item)))]
  }
  if (patch.pages !== undefined) {
    if (!patch.pages || typeof patch.pages !== 'object') throw new Error('pages 必须是对象')
    const pages = normalizePages(patch.pages)
    if (pages.mode === 'exact') pages.count = pages.count || 12
    out.pages = pages
  }
  if (patch.pageSize !== undefined) {
    if (!patch.pageSize || typeof patch.pageSize !== 'object') throw new Error('pageSize 必须是对象')
    if (patch.pageSize.preset !== undefined && !Object.hasOwn(PAGE_PRESETS, patch.pageSize.preset)) {
      throw new Error('pageSize.preset 取值无效')
    }
    out.pageSize = normalizePageSize(patch.pageSize)
  }
  if (patch.defaultStyle !== undefined) {
    if (!Object.hasOwn(STYLES, patch.defaultStyle)) throw new Error('defaultStyle 取值无效')
    out.defaultStyle = patch.defaultStyle
  }
  if (patch.depth !== undefined) {
    if (!DEPTHS.includes(patch.depth)) throw new Error('depth 取值无效')
    out.depth = patch.depth
  }
  if (patch.memoryConfirm !== undefined) {
    if (!MEMORY_MODES.includes(patch.memoryConfirm)) throw new Error('memoryConfirm 取值无效')
    out.memoryConfirm = patch.memoryConfirm
  }
  if (patch.memoryLimit !== undefined) {
    out.memoryLimit = clampNumber(patch.memoryLimit, 5, 200, DEFAULT_PREFERENCES.memoryLimit)
  }
  if (patch.promptTemplate !== undefined) {
    const text = String(patch.promptTemplate)
    if (text.length > 6000) throw new Error('自定义生成提示词不能超过 6000 字')
    out.promptTemplate = text
  }
  if (patch.fontSet !== undefined) {
    if (!Object.hasOwn(FONT_SETS, patch.fontSet)) throw new Error('fontSet 取值无效')
    out.fontSet = patch.fontSet
  }
  if (patch.reasoningChinese !== undefined) {
    out.reasoningChinese = patch.reasoningChinese !== false
  }
  if (patch.userType !== undefined) {
    if (!Object.hasOwn(USER_TYPES, patch.userType)) throw new Error('userType 取值无效')
    out.userType = patch.userType
  }
  if (patch.autoPersonal !== undefined) out.autoPersonal = patch.autoPersonal !== false
  if (patch.autoHistory !== undefined) out.autoHistory = patch.autoHistory !== false
  if (patch.templateFile !== undefined) {
    const name = String(patch.templateFile || '').trim()
    if (name && !/\.(pptx|png|jpg|jpeg|webp)$/i.test(name)) throw new Error('模板只支持 .pptx 或图片')
    out.templateFile = name
  }
  if (patch.useTemplate !== undefined) out.useTemplate = patch.useTemplate !== false
  if (patch.updateUrl !== undefined) {
    const url = String(patch.updateUrl || '').trim()
    if (url && !/^https?:\/\//i.test(url)) throw new Error('更新地址必须是 http(s) 链接')
    if (url.length > 500) throw new Error('更新地址太长')
    out.updateUrl = url
  }
  return out
}

export function pagesLabel(pages) {
  if (!pages) return ''
  if (pages.mode === 'exact') return `${pages.count} 页`
  return `${pages.min}–${pages.max} 页`
}

export function sizeLabel(size) {
  if (!size) return ''
  const base = PAGE_PRESETS[size.preset]?.label || '自定义'
  if (size.preset === 'custom') return `${base} · ${size.widthCm}×${size.heightCm} cm`
  return `${base}（${size.widthCm}×${size.heightCm} cm）`
}

/** 记忆库使用单文件 JSON；写入经 promise 队列串行化，先写临时文件再改名。 */
export class Store {
  constructor(root) {
    this.root = root
    this.file = path.join(root, 'store.json')
    this.uploadsDir = path.join(root, 'uploads')
    this.queue = Promise.resolve()
    // 同步读取，保证插件激活后第一次提示词组装就能拿到已有的人格与记忆，
    // 否则重启后的第一轮对话会误报「未完成初始设置」。
    this.state = this.loadSync()
    this.ready = Promise.resolve(this.state)
  }

  loadSync() {
    try {
      const raw = fsSync.readFileSync(this.file, 'utf8')
      return this.migrate(JSON.parse(raw))
    } catch (error) {
      if (error && error.code !== 'ENOENT') {
        console.error('[ppt-companion] 读取记忆库失败，改用空库：', error?.message || error)
      }
      return emptyState()
    }
  }

  migrate(parsed) {
    const state = emptyState()
    if (!parsed || typeof parsed !== 'object') return state
    if (parsed.persona && typeof parsed.persona === 'object') {
      const persona = parsed.persona
      state.persona = {
        name: String(persona.name || ''),
        gender: Object.hasOwn(GENDERS, persona.gender) ? persona.gender : 'neutral',
        personaType: Object.hasOwn(PERSONA_TYPES, persona.personaType) ? persona.personaType : 'lively',
        note: typeof persona.note === 'string' ? persona.note : '',
        load:
          Array.isArray(persona.load) && persona.load.length
            ? persona.load.map((item) => String(item)).slice(0, 40)
            : [...PERSONA_LOAD],
        avatar: normalizeAvatar(persona.avatar, { soft: true }),
        createdAt: Number(persona.createdAt) || Date.now(),
        lockedAt: Number(persona.lockedAt) || Number(persona.createdAt) || Date.now(),
        hash: String(persona.hash || ''),
      }
      if (!state.persona.hash) state.persona.hash = personaHash(state.persona)
    }

    if (parsed.deck && typeof parsed.deck === 'object' && Array.isArray(parsed.deck.slides)) {
      state.deck = parsed.deck
    }
    const prefs = parsed.preferences || {}
    state.preferences = { ...clone(DEFAULT_PREFERENCES), ...validatePreferences(prefs) }
    // v1 → v2 迁移：slideRange / aspect
    if (!prefs.pages && typeof prefs.slideRange === 'string') {
      if (prefs.slideRange === '20+') state.preferences.pages = { mode: 'range', min: 20, max: 40, count: 20 }
      else {
        const [min, max] = prefs.slideRange.split('-').map((item) => Number(item))
        if (Number.isFinite(min) && Number.isFinite(max)) {
          state.preferences.pages = { mode: 'range', min, max, count: Math.round((min + max) / 2) }
        }
      }
    }
    if (!prefs.pageSize && typeof prefs.aspect === 'string') {
      const legacy = { '16:9': '16:9', '4:3': '4:3', A4: 'A4' }[prefs.aspect]
      if (legacy) state.preferences.pageSize = normalizePageSize({ preset: legacy })
    }

    state.memories = Array.isArray(parsed.memories)
      ? parsed.memories
          .filter((item) => item && typeof item.text === 'string')
          .map((item) => ({
            id: String(item.id || randomUUID()),
            kind: Object.hasOwn(MEMORY_KINDS, item.kind) ? item.kind : 'note',
            text: item.text,
            page: Number.isFinite(Number(item.page)) ? Number(item.page) : null,
            ref: normalizeRef(item.ref),
            createdAt: Number(item.createdAt) || Date.now(),
            source: item.source === 'manual' ? 'manual' : item.source === 'auto' ? 'auto' : 'chat',
          }))
      : []
    state.proposals = Array.isArray(parsed.proposals)
      ? parsed.proposals
          .filter((item) => item && typeof item.content === 'string')
          .map((item) => ({
            id: String(item.id || randomUUID()),
            kind: item.kind === 'preference' ? 'preference' : 'memory',
            memoryKind: Object.hasOwn(MEMORY_KINDS, item.memoryKind) ? item.memoryKind : 'note',
            content: item.content,
            page: Number.isFinite(Number(item.page)) ? Number(item.page) : null,
            ref: normalizeRef(item.ref),
            field: typeof item.field === 'string' ? item.field : '',
            value: item.value ?? '',
            createdAt: Number(item.createdAt) || Date.now(),
          }))
      : []
    state.history = Array.isArray(parsed.history)
      ? parsed.history
          .filter((item) => item && typeof item.field === 'string')
          .slice(-50)
          .map((item) => ({
            id: String(item.id || randomUUID()),
            field: item.field,
            from: item.from ?? '',
            to: item.to ?? '',
            at: Number(item.at) || Date.now(),
          }))
      : []
    return state
  }

  read() {
    return this.state
  }

  /** 保存当前作品（最近一次生成的 deck 结构），供多轮修订使用。 */
  async setDeck(deck) {
    return this.write((state) => {
      state.deck = deck
      return clone(deck)
    })
  }

  async clearDeck() {
    return this.write((state) => {
      state.deck = null
      return null
    })
  }

  async persist() {
    const payload = JSON.stringify(this.state, null, 2)
    const temp = `${this.file}.${process.pid}.tmp`
    await fs.mkdir(this.root, { recursive: true })
    await fs.writeFile(temp, payload, 'utf8')
    await fs.rename(temp, this.file)
  }

  write(mutate) {
    const task = this.queue.then(async () => {
      const result = mutate(this.state)
      await this.persist()
      return result
    })
    this.queue = task.catch(() => {})
    return task
  }

  async createPersona(input) {
    const name = String(input?.name || '').trim()
    if (!name) throw new Error('请先填写名字')
    if (name.length > 24) throw new Error('名字不能超过 24 个字')
    if (!Object.hasOwn(GENDERS, input?.gender)) throw new Error('请选择性别')
    if (!Object.hasOwn(PERSONA_TYPES, input?.personaType)) throw new Error('请选择基础人格')
    return this.write((state) => {
      if (state.persona) {
        const error = new Error('人格已锁定，不能再修改')
        error.status = 409
        throw error
      }
      const now = Date.now()
      const persona = {
        name,
        gender: input.gender,
        personaType: input.personaType,
        note: typeof input.note === 'string' ? input.note.slice(0, 200) : '',
        load: [...PERSONA_LOAD],
        avatar: input.avatar ? normalizeAvatar(input.avatar) : null,
        createdAt: now,
        lockedAt: now,
        hash: '',
      }
      persona.hash = personaHash(persona)
      state.persona = persona
      if (input.preferences && typeof input.preferences === 'object') {
        state.preferences = { ...state.preferences, ...validatePreferences(input.preferences) }
      }
      return clone(persona)
    })
  }

  async updateAvatar(input) {
    const avatar = normalizeAvatar(input)
    return this.write((state) => {
      if (!state.persona) {
        const error = new Error('还没有人格，无法设置头像')
        error.status = 409
        throw error
      }
      state.persona.avatar = avatar
      return clone(avatar)
    })
  }

  async updatePreferences(patch, source = 'settings') {
    const next = validatePreferences(patch || {})
    return this.write((state) => {
      for (const [field, value] of Object.entries(next)) {
        const previous = state.preferences[field]
        if (JSON.stringify(previous) === JSON.stringify(value)) continue
        state.preferences[field] = value
        state.history.push({ id: randomUUID(), field, from: previous, to: value, at: Date.now() })
      }
      state.history = state.history.slice(-50)
      return clone(state.preferences)
    })
  }

  validateMemory(input) {
    const text = String(input?.text || '').trim()
    if (!text) throw new Error('记忆内容不能为空')
    if (text.length > MAX_TEXT) throw new Error('单条记忆不能超过 800 字')
    const kind = Object.hasOwn(MEMORY_KINDS, input?.kind) ? input.kind : 'note'
    let page = null
    if (input?.page !== undefined && input?.page !== null && input?.page !== '') {
      page = clampNumber(input.page, 1, 200, 0)
      if (!page) throw new Error('页码必须在 1–200 之间')
    }
    if (kind === 'slide' && !page) throw new Error('“具体某一页”需要填写页码')
    const ref = normalizeRef(input?.ref)
    if (input?.ref && !ref) throw new Error('参考必须是 http(s) 链接，或重新上传文件')
    return { text, kind, page, ref }
  }

  async addMemory(input, source = 'manual') {
    const parsed = this.validateMemory(input)
    return this.write((state) => {
      const memory = { id: randomUUID(), ...parsed, createdAt: Date.now(), source }
      state.memories.push(memory)
      return clone(memory)
    })
  }

  async updateMemory(id, input) {
    const parsed = this.validateMemory(input)
    return this.write((state) => {
      const memory = state.memories.find((item) => item.id === id)
      if (!memory) {
        const error = new Error('这条记忆不存在')
        error.status = 404
        throw error
      }
      Object.assign(memory, parsed)
      return clone(memory)
    })
  }

  async removeMemory(id) {
    return this.write((state) => {
      const index = state.memories.findIndex((item) => item.id === id)
      if (index < 0) {
        const error = new Error('这条记忆不存在')
        error.status = 404
        throw error
      }
      state.memories.splice(index, 1)
      return { removed: id }
    })
  }

  async propose(kind, content, extra = {}) {
    const value = String(content || '').trim()
    if (!value) throw new Error('提议内容不能为空')
    if (value.length > MAX_TEXT) throw new Error('提议内容不能超过 800 字')
    if (kind === 'preference') {
      if (!PROPOSABLE_PREFERENCES.includes(extra.field)) {
        throw new Error(`field 必须是 ${PROPOSABLE_PREFERENCES.join('、')} 之一`)
      }
      validatePreferences({ [extra.field]: extra.value })
    }
    const memoryPatch =
      kind === 'memory'
        ? this.validateMemory({
            text: value,
            kind: extra.memoryKind,
            page: extra.page,
            ref: extra.ref,
          })
        : null
    return this.write((state) => {
      const duplicate = state.memories.some((item) => item.text === value)
      if (duplicate) return { duplicate: true }
      const proposal = {
        id: randomUUID(),
        kind: kind === 'preference' ? 'preference' : 'memory',
        memoryKind: memoryPatch?.kind || 'note',
        page: memoryPatch?.page ?? null,
        ref: memoryPatch?.ref || null,
        content: value,
        field: typeof extra.field === 'string' ? extra.field : '',
        value: extra.value ?? '',
        createdAt: Date.now(),
      }
      state.proposals.push(proposal)
      state.proposals = state.proposals.slice(-20)
      return clone(proposal)
    })
  }

  async confirmProposal(id) {
    return this.write((state) => {
      const index = state.proposals.findIndex((item) => item.id === id)
      if (index < 0) {
        const error = new Error('这条提议已不存在')
        error.status = 404
        throw error
      }
      const [proposal] = state.proposals.splice(index, 1)
      if (proposal.kind === 'preference') {
        const patch = validatePreferences({ [proposal.field]: proposal.value })
        for (const [field, value] of Object.entries(patch)) {
          const previous = state.preferences[field]
          state.preferences[field] = value
          state.history.push({ id: randomUUID(), field, from: previous, to: value, at: Date.now() })
        }
        state.history = state.history.slice(-50)
      } else if (!state.memories.some((item) => item.text === proposal.content)) {
        state.memories.push({
          id: randomUUID(),
          kind: proposal.memoryKind || 'note',
          text: proposal.content,
          page: proposal.page ?? null,
          ref: proposal.ref || null,
          createdAt: Date.now(),
          source: 'chat',
        })
      } else {
        return { confirmed: id, proposal, duplicate: true }
      }
      return { confirmed: id, proposal }
    })
  }

  async dismissProposal(id) {
    return this.write((state) => {
      const index = state.proposals.findIndex((item) => item.id === id)
      if (index < 0) throw Object.assign(new Error('这条提议已不存在'), { status: 404 })
      const [proposal] = state.proposals.splice(index, 1)
      return { dismissed: id, proposal }
    })
  }

  /** 重置人格：必须输入当前人格名字；按设置清空人格、记忆、偏好与待确认提议。 */
  async resetPersona(confirmName) {
    const name = String(confirmName || '').trim()
    return this.write((state) => {
      if (!state.persona) {
        const error = new Error('还没有人格，无法重置')
        error.status = 409
        throw error
      }
      if (name !== state.persona.name) {
        const error = new Error('名字不一致，重置已取消')
        error.status = 400
        throw error
      }
      Object.assign(state, emptyState())
      return { ok: true }
    })
  }

  async saveUpload({ name, data }) {
    const safe = String(name || 'upload.bin')
      .replace(/[\\/:*?"<>|\r\n\t]/g, '_')
      .slice(-80)
    const ext = path.extname(safe).toLowerCase()
    if (!UPLOAD_EXTENSIONS.includes(ext)) {
      throw new Error(`只支持 ${UPLOAD_EXTENSIONS.join(' / ')} 这几种参考文件`)
    }
    const raw = String(data || '')
    const base64 = raw.includes(',') ? raw.slice(raw.indexOf(',') + 1) : raw
    const buffer = Buffer.from(base64, 'base64')
    if (!buffer.length) throw new Error('文件内容为空')
    if (buffer.length > MAX_UPLOAD) throw new Error('文件太大，上限 12 MB')
    const id = randomUUID()
    const fileName = `${id}-${safe}`
    const filePath = path.join(this.uploadsDir, fileName)
    await fs.mkdir(this.uploadsDir, { recursive: true })
    await fs.writeFile(filePath, buffer)
    return { path: filePath, name: safe, bytes: buffer.length }
  }

  /** 重置人格后清理参考文件，避免残留占空间。 */
  async purgeUploads() {
    try {
      const entries = await fs.readdir(this.uploadsDir)
      await Promise.all(
        entries.map((entry) => fs.rm(path.join(this.uploadsDir, entry), { force: true, recursive: true })),
      )
    } catch {
      /* 目录不存在时忽略 */
    }
  }

  snapshot() {
    return {
      version: STORE_VERSION,
      persona: this.state.persona,
      preferences: clone(this.state.preferences),
      memories: clone(this.state.memories),
      proposals: clone(this.state.proposals),
      history: clone(this.state.history),
      deck: clone(this.state.deck),
      dataDir: this.root,
      uploadsDir: this.uploadsDir,
    }
  }
}
