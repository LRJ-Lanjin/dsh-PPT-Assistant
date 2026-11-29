import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

/**
 * 轻量渲染冒烟测试：用极简 React 替身执行 client.js 里的组件，
 * 确认四个分页在真实数据结构下都能渲染出关键文案（不依赖浏览器）。
 * 只覆盖 useState / useEffect / useMemo / useRef / useContext 和类组件。
 */

const here = path.dirname(fileURLToPath(import.meta.url))
const clientPath = path.join(here, '..', 'client.js')

function escapeHtml(value) {
  return String(value).replace(/[&<>]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[char])
}

function makeReact() {
  const react = {
    __current: null,
    __hookIndex: 0,
    __ctx: null,
    seed: {},
    contexts: [],
  }

  react.createElement = (type, props, ...children) => ({
    type,
    props: { ...(props || {}), children: children.length > 1 ? children : children[0] },
  })
  react.Fragment = Symbol('fragment')

  class Component {
    constructor(props) {
      this.props = props
    }
  }
  react.Component = Component

  react.createContext = (defaultValue) => {
    const ctx = { defaultValue, isContext: true }
    const Provider = function Provider(props) {
      return props.children
    }
    Provider.__isProvider = true
    Provider.__ctxRef = ctx
    ctx.Provider = Provider
    return ctx
  }
  react.useContext = (ctx) => {
    if (react.__ctx && react.__ctx.isContext === ctx) return react.__ctx.value
    return ctx.defaultValue
  }

  react.useState = (initial) => {
    const inst = react.__current
    const i = react.__hookIndex++
    const preseed = react.seed[inst.name] ? react.seed[inst.name][i] : undefined
    if (!(i in inst.states)) {
      inst.states[i] = preseed !== undefined ? preseed : typeof initial === 'function' ? initial() : initial
    }
    return [inst.states[i], () => {}]
  }
  react.useEffect = () => {
    react.__hookIndex += 1
  }
  react.useMemo = (fn) => {
    react.__hookIndex += 1
    return fn()
  }
  react.useCallback = (fn) => {
    react.__hookIndex += 1
    return fn
  }
  react.useRef = (initial) => {
    const inst = react.__current
    const i = react.__hookIndex++
    if (!(i in inst.refs)) inst.refs[i] = { current: initial }
    return inst.refs[i]
  }
  return react
}

function render(react, node, depth = 0) {
  if (node === null || node === undefined || node === false || node === true) return ''
  if (typeof node === 'string' || typeof node === 'number') return escapeHtml(node)
  if (Array.isArray(node)) return node.map((child) => render(react, child, depth)).join('')
  if (depth > 80) throw new Error('render depth exceeded')
  const { type, props } = node

  if (typeof type === 'string') {
    return `<${type}>${render(react, props.children, depth + 1)}</${type}>`
  }
  if (typeof type !== 'function') return ''

  if (type.__isProvider) {
    const previous = react.__ctx
    react.__ctx = { isContext: type.__ctxRef, value: props.value }
    try {
      return render(react, props.children, depth + 1)
    } finally {
      react.__ctx = previous
    }
  }

  if (type.prototype && type.prototype instanceof react.Component) {
    const instance = new type(props)
    return render(react, instance.render(), depth + 1)
  }

  const instance = { name: type.name || 'anon', states: [], refs: {} }
  const previous = react.__current
  const previousIndex = react.__hookIndex
  react.__current = instance
  react.__hookIndex = 0
  let output
  try {
    output = type(props)
  } finally {
    react.__current = previous
    react.__hookIndex = previousIndex
  }
  return render(react, output, depth + 1)
}

async function loadClient() {
  const source = await fs.readFile(clientPath, 'utf8')
  const react = makeReact()
  let captured
  const fakeWindow = {
    __ModuleLoader__: {
      load(module) {
        captured = module
      },
    },
    localStorage: { getItem: () => null, setItem: () => {} },
    setInterval: () => 0,
    clearInterval: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
  }
  const requireFn = (name) => {
    if (name === 'react') return react
    throw new Error(`unexpected require: ${name}`)
  }
  const run = new Function('window', 'require', 'document', source)
  run(fakeWindow, requireFn, { hidden: false, addEventListener() {}, removeEventListener() {} })

  const factory = captured.factory(requireFn)
  const registrations = []
  const ctx = {
    locale: { getSnapshot: () => ({ id: 'zh' }), subscribe: () => () => {} },
    slots: {
      inject(_key, callback) {
        return callback()
      },
      register(options, component) {
        registrations.push({ options, component })
        return () => {}
      },
    },
    effect(callback) {
      return callback()
    },
  }
  factory.apply(ctx)
  const page = registrations.find((item) => item.options.name === 'settings.section')
  assert.ok(page, 'settings.section 未注册')
  return { react, page: page.component, registrations }
}

const snapshot = {
  version: 2,
  dataDir: '/root/projects/.dsh/data/ppt-companion',
  uploadsDir: '/root/projects/.dsh/data/ppt-companion/uploads',
  persona: {
    name: '小澜',
    gender: 'female',
    personaType: 'lively',
    note: '',
    avatar: { type: 'emoji', value: '🌸' },
    load: ['CETACEA_LOLI', 'MODE_TAIL_FLUKES', 'LANG_ZH_CN_ONLY'],
    createdAt: 1795875697341,
    lockedAt: 1795875697341,
    hash: 'a69dad5900bd7a8bb86d54b1d9c3971c51b83eeaecfe9ee7cbb4fe7fc169ab80',
  },
  preferences: {
    scenes: ['teaching', 'report'],
    pages: { mode: 'range', min: 8, max: 12, count: 12 },
    pageSize: { preset: '16:9', widthCm: 33.87, heightCm: 19.05 },
    styles: ['business', 'minimal'],
    defaultStyle: 'business',
    depth: 'pptx',
    memoryConfirm: 'confirm',
    memoryLimit: 40,
    promptTemplate: '',
    fontSet: 'modern',
    reasoningChinese: true,
    userType: 'teacher',
    autoPersonal: true,
    autoHistory: true,
  },
  memories: [
    { id: 'm1', kind: 'style', text: '暗底朱红点缀', page: null, ref: null, createdAt: 1795875697341, source: 'chat' },
    { id: 'm2', kind: 'slide', text: '左图右文', page: 3, ref: null, createdAt: 1795875697341, source: 'manual' },
  ],
  proposals: [
    { id: 'p1', kind: 'memory', memoryKind: 'deck', content: '按课时出', page: null, ref: null, field: '', value: '', createdAt: 1795875697341 },
  ],
  history: [
    { id: 'h1', field: 'pages', from: { mode: 'range', min: 8, max: 12 }, to: { mode: 'exact', count: 12 }, at: 1795875697341 },
  ],
  deck: {
    title: '测试作品',
    slides: [
      { kind: 'content', title: '第一页', bullets: ['要点：甲'], note: '' },
      { kind: 'table', title: '第二页', table: { headers: ['a'], rows: [['1']] }, note: '' },
    ],
    revision: 2,
    updatedAt: 1795875697341,
    fileName: 'demo.pptx',
  },
}

for (const [tab, markers] of [
  ['persona', ['小澜', '人格指纹', '记忆', '换头像', '用户类型', '人格核心代码', 'CETACEA_LOLI']],
  ['memory', ['手动记一条', '具体一页', '参考']],
  ['prefs', ['页数', '页面尺寸', '字体方案', '中文思考', '保存偏好']],
  ['guide', ['新手上路', '常见问题']],
  ['settings', ['重置人格', '提示词预览', '存储格式', '检查更新', '关于本项目', 'V0.6.0', '去 GitHub 点 Star']],
  ['deck', ['测试作品', '第一页', '第二页', '第 2 版', '编辑', '删除']],
]) {
  test(`设置页 ${tab} 分页可渲染`, async () => {
    const { react, page } = await loadClient()
    react.seed.SettingsPage = { 3: snapshot, 8: tab, 9: null, 0: 'zh' }
    const html = render(react, { type: page, props: {} })
    for (const marker of markers) {
      assert.ok(html.includes(marker), `${tab} 缺少「${marker}」`)
    }
  })
}

test('未初始化时渲染 9 问向导首屏', async () => {
  const { react, page } = await loadClient()
  react.seed.SettingsPage = { 3: { ...snapshot, persona: null }, 8: 'persona', 9: null, 0: 'zh' }
  const html = render(react, { type: page, props: {} })
  assert.ok(html.includes('先认识一下'))
  assert.ok(html.includes('开始设置'))
})

test('向导第 5 题渲染页数与尺寸编辑器', async () => {
  const { react, page } = await loadClient()
  react.seed.SettingsPage = { 3: { ...snapshot, persona: null }, 8: 'persona', 9: null, 0: 'zh' }
  react.seed.Wizard = {
    0: 'step',
    1: 5,
    2: {
      name: '小澜',
      gender: 'female',
      personaType: 'lively',
      scenes: ['teaching'],
      userType: 'teacher',
      avatar: '',
      pages: { mode: 'range', min: 8, max: 12, count: 12 },
      pageSize: { preset: '16:9', widthCm: 33.87, heightCm: 19.05 },
      styles: ['business'],
      defaultStyle: 'business',
      depth: 'pptx',
      memoryConfirm: 'confirm',
      promptTemplate: '',
    },
    3: '',
    4: false,
  }
  const html = render(react, { type: page, props: {} })
  assert.ok(html.includes('页数'))
  assert.ok(html.includes('页面尺寸'))
  assert.ok(html.includes('自定义'))
  assert.ok(html.includes('最少'))
})

test('向导名字步显示头像选择', async () => {
  const { react, page } = await loadClient()
  react.seed.SettingsPage = { 3: { ...snapshot, persona: null }, 8: 'persona', 9: null, 0: 'zh' }
  react.seed.Wizard = { 0: 'step', 1: 0, 2: { name: '', gender: '', personaType: 'lively', avatar: '', userType: 'other', scenes: [] }, 3: '', 4: false }
  const html = render(react, { type: page, props: {} })
  assert.ok(html.includes('🌸') || html.includes('🐳'))
  assert.ok(html.includes('选个头像'))
})

test('向导身份步显示身份选项', async () => {
  const { react, page } = await loadClient()
  react.seed.SettingsPage = { 3: { ...snapshot, persona: null }, 8: 'persona', 9: null, 0: 'zh' }
  react.seed.Wizard = { 0: 'step', 1: 3, 2: { name: '小澜', gender: 'female', personaType: 'lively', avatar: '', userType: 'teacher', scenes: [] }, 3: '', 4: false }
  const html = render(react, { type: page, props: {} })
  assert.ok(html.includes('老师'))
  assert.ok(html.includes('职场人'))
})

test('向导摘要页显示页数与尺寸', async () => {
  const { react, page } = await loadClient()
  react.seed.SettingsPage = { 3: { ...snapshot, persona: null }, 8: 'persona', 9: null, 0: 'zh' }
  react.seed.Wizard = {
    0: 'review',
    1: 8,
    2: {
      name: '小澜',
      gender: 'female',
      personaType: 'lively',
      scenes: ['teaching'],
      pages: { mode: 'exact', min: 8, max: 12, count: 14 },
      pageSize: { preset: 'custom', widthCm: 30, heightCm: 17 },
      styles: ['business'],
      defaultStyle: 'business',
      depth: 'pptx',
      memoryConfirm: 'confirm',
      promptTemplate: '',
    },
    3: '',
    4: false,
  }
  const html = render(react, { type: page, props: {} })
  assert.ok(html.includes('确认并锁定人格'))
  assert.ok(html.includes('14 页'))
  assert.ok(html.includes('30×17 cm'))
})

test('底部确认面板渲染待确认提议', async () => {
  const { react, registrations } = await loadClient()
  const overlay = registrations.find((item) => item.options.name === 'shell.overlay')
  assert.ok(overlay, 'shell.overlay 未注册')
  react.seed.Overlay = { 0: 'zh', 3: snapshot, 8: '' }
  const html = render(react, { type: overlay.component, props: {} })
  assert.ok(html.includes('pptc-sheet'))
  assert.ok(html.includes('记忆确认'))
  assert.ok(html.includes('按课时出'))
  assert.ok(html.includes('记住'))
  assert.ok(html.includes('稍后'))
})

test('收起面板时显示待确认胶囊', async () => {
  const { react, registrations } = await loadClient()
  const overlay = registrations.find((item) => item.options.name === 'shell.overlay')
  react.seed.Overlay = { 0: 'zh', 3: snapshot, 8: '' }
  const expanded = render(react, { type: overlay.component, props: {} })
  react.seed.Overlay = { 0: 'zh', 3: snapshot, 8: 'p1' }
  const collapsed = render(react, { type: overlay.component, props: {} })
  assert.ok(expanded.includes('记忆确认'))
  assert.ok(collapsed.includes('待确认记忆'))
  assert.ok(!collapsed.includes('记忆确认'))
})

test('没有待确认且已有人格时不渲染任何浮层', async () => {
  const { react, registrations } = await loadClient()
  const overlay = registrations.find((item) => item.options.name === 'shell.overlay')
  react.seed.Overlay = { 0: 'zh', 3: { ...snapshot, proposals: [] }, 8: '' }
  const html = render(react, { type: overlay.component, props: {} })
  const body = html.replace(/<style>[\s\S]*<\/style>/g, '').trim()
  assert.ok(!body.includes('记忆确认'))
  assert.ok(!body.includes('待确认记忆'))
  assert.ok(!body.includes('初始设置'))
})

test('作品页空状态引导导入自己的 pptx', async () => {
  const { react, page } = await loadClient()
  react.seed.SettingsPage = { 3: { ...snapshot, deck: null }, 8: 'deck', 9: null, 0: 'zh' }
  const html = render(react, { type: page, props: {} })
  assert.ok(html.includes('放进来'))
  assert.ok(html.includes('导入'))
})
