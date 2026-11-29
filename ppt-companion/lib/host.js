import fs from 'node:fs/promises'
import path from 'node:path'
import { FONT_SETS, MEMORY_KINDS, PAGE_PRESETS, Store, STYLES, dataRoot } from './store.js'
import { buildPrompt } from './prompt.js'
import { generatePptx, MIN_CM, MAX_CM } from './generate.js'
import { SLIDE_KINDS, normalizeSlides } from './slides.js'
import { importDeck, reviseDeck } from './deck.js'
import { analyzeTemplate } from './template.js'
import { registerRoutes } from './api.js'

export const inject = ['tools', 'webServer', 'systemPrompt']

export { APP_VERSION } from './version.js'

function textBlock(text) {
  return [{ type: 'text', text }]
}

async function deliverToWorkspace(ctx, exec, filePath, fileName) {
  const workingDirectory = ctx.get('workingDirectory')
  if (!workingDirectory || !exec?.agent) return ''
  try {
    const cwd = await workingDirectory.ensure(exec.agent, exec.signal)
    if (!cwd) return ''
    const targetDir = path.join(cwd, 'PPT成品')
    await fs.mkdir(targetDir, { recursive: true })
    const target = path.join(targetDir, fileName)
    await fs.copyFile(filePath, target)
    return target
  } catch {
    return ''
  }
}


function formatDay(timestamp) {
  const date = new Date(timestamp)
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function clampCm(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) return undefined
  return Math.min(MAX_CM, Math.max(MIN_CM, Math.round(number * 100) / 100))
}



function createImportTool(store, filesDir) {
  return {
    name: 'ppt_import',
    description:
      '把用户上传的 .pptx 导入为当前作品（只取文字，沿用它的配色字体），之后可以逐页用 ppt_revise 修改，或直接重新生成。',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string', description: '上传的 .pptx 文件名；省略时用最新上传的一个' },
      },
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          fileName: { type: 'string' },
          downloadUrl: { type: 'string' },
          slideCount: { type: 'number' },
          message: { type: 'string' },
        },
      },
      render(args, value) {
        return textBlock(String(value?.message || '已导入作品。'))
      },
    },
    async execute(args) {
      const entries = await fs.readdir(store.uploadsDir).catch(() => [])
      const candidates = entries.filter((entry) => /\.pptx$/i.test(entry)).sort()
      if (!candidates.length) throw new Error('还没有上传 .pptx：先让用户在「设置 → 记忆」上传')
      const name = String(args?.name || '').trim() || candidates[candidates.length - 1]
      const { deck, result } = await importDeck(store, filesDir, name)
      const downloadUrl = `/api/ppt-companion/files/${encodeURIComponent(result.fileName)}`
      const outline = deck.slides
        .map((slide, index) => `${index + 1}. ${slide.title || '（无标题）'}`)
        .join('\n')
      return {
        fileName: result.fileName,
        downloadUrl,
        slideCount: result.slideCount,
        message: [
          `已导入《${deck.title}》：${deck.slides.length} 页正文（原文件 ${name}）`,
          `下载：[${result.fileName}](${downloadUrl})`,
          `正文页：\n${outline}`,
          '要继续改就说「第 N 页换成…」，我会用 ppt_revise 局部修改。',
        ].join('\n'),
      }
    },
  }
}

function createReviseTool(ctx, store, filesDir) {
  return {
    name: 'ppt_revise',
    description:
      '只改当前作品的某一页字段并重新生成整份文件，用于「第 3 页第二个要点换成…」这类修订。没有当前作品时先用 ppt_generate 生成。',
    parameters: {
      type: 'object',
      properties: {
        page: {
          type: 'number',
          description: '正文页序号（从 1 开始，不含封面）；新增页时可省略',
        },
        op: {
          type: 'string',
          enum: ['update', 'delete', 'add'],
          description: 'update=改这一页（默认），delete=删除这一页，add=在末尾新增一页',
        },
        changes: {
          type: 'object',
          description: '只写要改的字段；新增页时等同于新页内容',
          properties: {
            kind: { type: 'string', enum: SLIDE_KINDS, description: '页型，不填则沿用原页型' },
            title: { type: 'string' },
            subtitle: { type: 'string' },
            bullets: { type: 'array', items: { type: 'string' } },
            body: { type: 'string' },
            cards: { type: 'array', items: { type: 'object' } },
            items: { type: 'array', items: { type: 'object' } },
            steps: { type: 'array', items: { type: 'string' } },
            left: { type: 'object' },
            right: { type: 'object' },
            table: { type: 'object' },
            chart: { type: 'object' },
            note: { type: 'string', description: '演讲者备注' },
          },
        },
        instruction: { type: 'string', description: '用户原话，便于回执' },
      },
      required: ['changes'],
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          fileName: { type: 'string' },
          filePath: { type: 'string' },
          downloadUrl: { type: 'string' },
          slideCount: { type: 'number' },
          message: { type: 'string' },
        },
      },
      render(args, value) {
        return textBlock(String(value?.message || '已更新演示文稿。'))
      },
    },
    async execute(args, exec) {
      const input = args || {}
      const deck = store.read().deck
      const { slides, result, op, index } = await reviseDeck(deck, input, filesDir)
      const workspaceFile = await deliverToWorkspace(ctx, exec, result.filePath, result.fileName)
      const downloadUrl = `/api/ppt-companion/files/${encodeURIComponent(result.fileName)}`
      try {
        await store.setDeck({
          ...deck,
          slides,
          fileName: result.fileName,
          filePath: result.filePath,
          workspaceFile,
          updatedAt: Date.now(),
          revision: (Number(deck.revision) || 1) + 1,
        })
      } catch {
        /* 保存失败不影响本次交付 */
      }
      const outline = result.summary
        .slice(1)
        .map((item) => `${item.index - 1}. ${item.title}`)
        .join('\n')
      const action =
        op === 'delete'
          ? `已删除第 ${index + 1} 页`
          : op === 'add'
            ? '已在末尾新增一页'
            : `已更新第 ${index + 1} 页${input.instruction ? `：${input.instruction}` : ''}`
      return {
        fileName: result.fileName,
        filePath: workspaceFile || result.filePath,
        downloadUrl,
        slideCount: result.slideCount,
        message: [
          `${action}，重新生成 ${result.slideCount} 页：${result.fileName}`,
          `下载：[${result.fileName}](${downloadUrl})`,
          workspaceFile ? `工作区文件：${workspaceFile}` : '',
          `正文页：\n${outline}`,
        ]
          .filter(Boolean)
          .join('\n'),
      }
    },
  }
}

function createGenerateTool(ctx, store, filesDir) {
  return {
    name: 'ppt_generate',
    description:
      '把已经确定的内容排成一份 .pptx 并保存，返回文件名、页数、尺寸与下载链接。只在主题、受众和页数基本明确时调用；不要用它输出大纲。',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: '封面主标题，12 字以内最佳' },
        subtitle: { type: 'string', description: '副标题或一句话说明，可省略' },
        author: { type: 'string', description: '署名，可省略' },
        template: {
          type: 'string',
          description: '参考模板文件名（已上传的 .pptx 或图片）；省略时使用设置里的默认模板，填 none 表示本次不套用',
        },
        style: {
          type: 'string',
          enum: Object.keys(STYLES),
          description: '视觉风格；省略时使用设置里的默认风格',
        },
        fontSet: {
          type: 'string',
          enum: Object.keys(FONT_SETS),
          description: '字体方案；省略时使用设置里的默认值。literary=宋体标题+楷体引文，适合语文/文学课件',
        },
        pagePreset: {
          type: 'string',
          enum: Object.keys(PAGE_PRESETS),
          description: '页面尺寸预设；省略时使用设置里的默认值。填 custom 时必须同时给 pageWidthCm 和 pageHeightCm',
        },
        pageWidthCm: {
          type: 'number',
          description: `自定义页宽（厘米，${MIN_CM}–${MAX_CM}）；仅在需要覆盖默认尺寸时填写`,
        },
        pageHeightCm: {
          type: 'number',
          description: `自定义页高（厘米，${MIN_CM}–${MAX_CM}）；仅在需要覆盖默认尺寸时填写`,
        },
        pageCount: {
          type: 'number',
          description: '目标总页数（含封面），用于核对；实际页数由 slides 决定',
        },
        slides: {
          type: 'array',
          description: '正文页，按播放顺序；封面会自动生成，不要重复写封面',
          minItems: 1,
          items: {
            type: 'object',
            properties: {
              kind: {
                type: 'string',
                enum: SLIDE_KINDS,
                description:
                  'content=要点页，section=章节页，quote=金句页，stats=数据页，closing=结束页，practice=练习页，card=知识卡，timeline=时间轴，process=流程页，compare=对比，table=表格，chart=图表',
              },
              title: { type: 'string', description: '本页标题' },
              subtitle: { type: 'string', description: '可省略的副标题' },
              bullets: {
                type: 'array',
                items: { type: 'string' },
                description: '每页 3–6 条，推荐写成「短标题：一句话解释」',
              },
              stats: {
                type: 'array',
                description: '仅 stats 页使用，2–4 组',
                items: {
                  type: 'object',
                  properties: {
                    value: { type: 'string', description: '大号数字，如 87%' },
                    label: { type: 'string', description: '数字对应的说明' },
                  },
                  required: ['value', 'label'],
                },
              },
              quote: { type: 'string', description: '仅 quote 页使用' },
              body: {
                type: 'string',
                description: '无要点时的一段完整文字；practice 页用作参考答案',
              },
              cards: {
                type: 'array',
                description: '仅 card 页使用，2–4 张：{title, text}',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string' },
                    text: { type: 'string' },
                  },
                  required: ['title'],
                },
              },
              items: {
                type: 'array',
                description: '仅 timeline 页使用，3–6 条：{label, text}',
                items: {
                  type: 'object',
                  properties: {
                    label: { type: 'string', description: '时间或阶段' },
                    text: { type: 'string' },
                  },
                  required: ['label'],
                },
              },
              steps: {
                type: 'array',
                items: { type: 'string' },
                description: '仅 process 页使用，3–5 步',
              },
              left: {
                type: 'object',
                description: '仅 compare 页使用：{title, bullets:[…]}',
                properties: {
                  title: { type: 'string' },
                  bullets: { type: 'array', items: { type: 'string' } },
                },
              },
              right: {
                type: 'object',
                description: '仅 compare 页使用：{title, bullets:[…]}',
                properties: {
                  title: { type: 'string' },
                  bullets: { type: 'array', items: { type: 'string' } },
                },
              },
              table: {
                type: 'object',
                description: '仅 table 页使用：表头与行数据',
                properties: {
                  headers: { type: 'array', items: { type: 'string' } },
                  rows: {
                    type: 'array',
                    items: { type: 'array', items: { type: 'string' } },
                  },
                },
                required: ['headers', 'rows'],
              },
              chart: {
                type: 'object',
                description: '仅 chart 页使用：图表数据',
                properties: {
                  type: { type: 'string', enum: ['bar', 'barH', 'line', 'pie', 'doughnut'] },
                  categories: { type: 'array', items: { type: 'string' } },
                  series: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        name: { type: 'string' },
                        values: { type: 'array', items: { type: 'number' } },
                      },
                      required: ['name', 'values'],
                    },
                  },
                },
                required: ['type', 'categories', 'series'],
              },
              note: { type: 'string', description: '演讲者备注，写讲这页时要说的话' },
            },
            required: ['title'],
          },
        },
      },
      required: ['title', 'slides'],
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          fileName: { type: 'string' },
          filePath: { type: 'string' },
          downloadUrl: { type: 'string' },
          slideCount: { type: 'number' },
          pageSize: { type: 'string' },
          message: { type: 'string' },
        },
      },
      render(args, value) {
        return textBlock(String(value?.message || '已生成演示文稿。'))
      },
    },
    async execute(args, exec) {
      const input = args || {}
      const prefs = store.read().preferences
      const requestedTemplate = String(input.template || '').trim()
      const templateName =
        requestedTemplate === 'none'
          ? ''
          : requestedTemplate || (prefs.useTemplate === false ? '' : prefs.templateFile || '')
      let theme = null
      let templateLabel = ''
      if (templateName) {
        try {
          const buffer = await fs.readFile(path.join(store.uploadsDir, templateName))
          const analysis = await analyzeTemplate(templateName, buffer)
          theme = analysis.theme || null
          templateLabel = templateName
        } catch {
          theme = null
        }
      }
      const style = STYLES[input.style] ? input.style : prefs.defaultStyle
      const widthCm = clampCm(input.pageWidthCm)
      const heightCm = clampCm(input.pageHeightCm)
      const fallbackSize = prefs.pageSize || { preset: '16:9', widthCm: 33.87, heightCm: 19.05 }
      const pageSize =
        widthCm && heightCm
          ? { preset: 'custom', widthCm, heightCm }
          : input.pagePreset && PAGE_PRESETS[input.pagePreset]
            ? {
                preset: input.pagePreset,
                widthCm: PAGE_PRESETS[input.pagePreset].widthCm,
                heightCm: PAGE_PRESETS[input.pagePreset].heightCm,
              }
            : fallbackSize

      const normalizedSlides = normalizeSlides(input.slides)
      const fontSet = FONT_SETS[input.fontSet] ? input.fontSet : prefs.fontSet
      const deckOptions = {
        title: input.title || '演示文稿',
        subtitle: input.subtitle || '',
        author: input.author || '',
        style,
        pageSize,
        theme,
        fontSet,
        slides: normalizedSlides,
      }
      const result = await generatePptx(deckOptions, filesDir)
      if (prefs.autoHistory !== false && store.read().persona) {
        try {
          await store.addMemory(
            {
              kind: 'history',
              text: `${formatDay(Date.now())} 生成了《${input.title || '演示文稿'}》（${result.slideCount} 页 · ${result.pageSize.widthCm}×${result.pageSize.heightCm} cm）`,
            },
            'auto',
          )
        } catch {
          /* 自动记录失败不影响交付 */
        }
      }
      const workspaceFile = await deliverToWorkspace(ctx, exec, result.filePath, result.fileName)
      try {
        await store.setDeck({
          title: deckOptions.title,
          subtitle: deckOptions.subtitle,
          author: deckOptions.author,
          style,
          fontSet,
          pageSize,
          theme,
          template: templateLabel,
          slides: normalizedSlides,
          fileName: result.fileName,
          filePath: result.filePath,
          workspaceFile,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          revision: 1,
        })
      } catch {
        /* 保存作品失败不影响交付 */
      }
      const downloadUrl = `/api/ppt-companion/files/${encodeURIComponent(result.fileName)}`
      const outline = result.summary
        .slice(1)
        .map((item) => `${item.index}. ${item.title}`)
        .join('\n')
      const countNote =
        Number(input.pageCount) > 0 && Number(input.pageCount) !== result.slideCount
          ? `目标 ${input.pageCount} 页，实际 ${result.slideCount} 页；需要对齐就补删内容再生成一次。`
          : ''
      const message = [
        `已生成 ${result.slideCount} 页的 PPT：${result.fileName}`,
        countNote,
        `下载：[${result.fileName}](${downloadUrl})`,
        workspaceFile ? `工作区文件：${workspaceFile}` : `本地路径：${result.filePath}`,
        `尺寸：${result.pageSize.widthCm}×${result.pageSize.heightCm} cm · ${STYLES[style] || style}`,
        templateLabel ? `已套用模板：${templateLabel}` : '',
        outline ? `页面结构：\n${outline}` : '',
      ]
        .filter(Boolean)
        .join('\n')
      return {
        fileName: result.fileName,
        filePath: workspaceFile || result.filePath,
        downloadUrl,
        slideCount: result.slideCount,
        pageSize: `${result.pageSize.widthCm}×${result.pageSize.heightCm}cm`,
        message,
      }
    },
    presentCall(args) {
      const title = String(args?.title || '演示文稿')
      return {
        card: 'generic',
        title: `生成 PPT · ${title}`,
        kind: 'other',
        rawInput: args,
      }
    },
  }
}

function createProposeTool(store) {
  return {
    name: 'ppt_propose',
    description:
      '提交一条长期记忆或一条偏好修改，等待用户在界面上确认；确认前不算记住。不要用它保存临时信息。',
    parameters: {
      type: 'object',
      properties: {
        kind: {
          type: 'string',
          enum: ['memory', 'preference'],
          description: 'memory=长期记忆，preference=改一项默认偏好',
        },
        memoryKind: {
          type: 'string',
          enum: Object.keys(MEMORY_KINDS),
          description:
            'kind=memory 时填写：style=风格偏好，deck=喜欢的整份 PPT，slide=具体某一页，taboo=禁忌/必带，note=其他',
        },
        content: {
          type: 'string',
          description: '要记住的原话或结论，一句话说清，例如「以后默认 16:9、10 页左右」',
        },
        page: {
          type: 'number',
          description: 'memoryKind=slide 时填页码；其他类型可省略',
        },
        refUrl: {
          type: 'string',
          description: '参考链接（http/https），仅在用户提供了链接时填写',
        },
        refFile: {
          type: 'string',
          description: '参考文件的本地绝对路径（用户上传的 .pptx 或截图），仅在确有文件时填写',
        },
        refLabel: {
          type: 'string',
          description: '参考文件的展示名，可省略',
        },
        field: {
          type: 'string',
          enum: [
            'pages',
            'pageSize',
            'defaultStyle',
            'depth',
            'memoryConfirm',
            'memoryLimit',
            'promptTemplate',
            'fontSet',
            'reasoningChinese',
          ],
          description: 'kind=preference 时必填，取要修改的偏好名',
        },
        value: {
          description: 'kind=preference 时必填，取该偏好的新值',
        },
      },
      required: ['kind', 'content'],
    },
    output: {
      schema: {
        type: 'object',
        properties: {
          status: { type: 'string' },
          proposalId: { type: 'string' },
          message: { type: 'string' },
        },
      },
      render(args, value) {
        return textBlock(String(value?.message || '已提交，等待用户确认。'))
      },
    },
    async execute(args) {
      const input = args || {}
      if (input.kind === 'preference' && (!input.field || input.value === undefined)) {
        throw new Error('kind=preference 时必须同时给出 field 和 value')
      }
      const ref =
        input.refUrl && /^https?:\/\//i.test(String(input.refUrl))
          ? { type: 'url', value: String(input.refUrl), label: String(input.refLabel || '') }
          : input.refFile
            ? { type: 'file', value: String(input.refFile), label: String(input.refLabel || '') }
            : null
      const proposal = await store.propose(
        input.kind === 'preference' ? 'preference' : 'memory',
        input.content,
        {
          field: input.field,
          value: input.value,
          memoryKind: input.memoryKind,
          page: input.page,
          ref,
        },
      )
      if (proposal?.duplicate) {
        return {
          status: 'duplicate',
          proposalId: '',
          message: '这条内容已经在长期记忆里了，不需要重复保存。',
        }
      }
      return {
        status: 'pending',
        proposalId: proposal.id,
        message:
          '已提交给用户确认。界面出现确认卡后，用户点「记住」才会真正保存；现在不要对用户说「已记住」。',
      }
    },
  }
}

function createRememberTool(store) {
  return {
    name: 'ppt_remember',
    description:
      '直接写入一条长期记忆，不需要用户确认。只用于用户亲口说出的个人信息（生日、称呼、家人、身份、重要日期）和共同经历；风格/偏好类信息仍用 ppt_propose。',
    parameters: {
      type: 'object',
      properties: {
        kind: {
          type: 'string',
          enum: Object.keys(MEMORY_KINDS),
          description: 'person=个人信息，history=共同经历；其他类型请用 ppt_propose',
        },
        content: { type: 'string', description: '要记住的事实，一句话说清，例如「用户生日是 3 月 14 日」' },
        page: { type: 'number', description: '仅 slide 类需要，其他可省略' },
        refUrl: { type: 'string', description: '参考链接，可省略' },
        refFile: { type: 'string', description: '参考文件路径，可省略' },
      },
      required: ['kind', 'content'],
    },
    output: {
      schema: { type: 'object', properties: { status: { type: 'string' }, id: { type: 'string' }, message: { type: 'string' } } },
      render(args, value) {
        return textBlock(String(value?.message || '已记入长期记忆。'))
      },
    },
    async execute(args) {
      const input = args || {}
      const ref =
        input.refUrl && /^https?:\/\//i.test(String(input.refUrl))
          ? { type: 'url', value: String(input.refUrl) }
          : input.refFile
            ? { type: 'file', value: String(input.refFile) }
            : null
      const memory = await store.addMemory(
        { kind: input.kind, text: input.content, page: input.page, ref },
        'auto',
      )
      return { status: 'saved', id: memory.id, message: '已记入长期记忆（无需确认）。回复里自然提一句即可，不要说“已提交确认”。' }
    },
  }
}

export function apply(ctx) {
  const root = dataRoot()
  const filesDir = path.join(root, 'files')
  const store = new Store(root)
  store.ready.catch((error) => {
    console.error('[ppt-companion] 初始化记忆库失败：', error?.message || error)
  })

  ctx.effect(() => registerRoutes(ctx, store, filesDir))
  ctx.effect(() =>
    ctx.systemPrompt.section({
      name: 'ppt-companion',
      order: 700,
      text: () => buildPrompt(store.read()),
    }),
  )
  ctx.effect(() => ctx.tools.register(createGenerateTool(ctx, store, filesDir)))
  ctx.effect(() => ctx.tools.register(createReviseTool(ctx, store, filesDir)))
  ctx.effect(() => ctx.tools.register(createImportTool(store, filesDir)))
  ctx.effect(() => ctx.tools.register(createProposeTool(store)))
  ctx.effect(() => ctx.tools.register(createRememberTool(store)))
}
