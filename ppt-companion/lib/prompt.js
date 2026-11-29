import {
  FONT_SETS,
  GENDERS,
  MEMORY_KINDS,
  PERSONA_LOAD_GLOSS,
  PERSONA_TYPES,
  SCENES,
  STYLES,
  pagesLabel,
  sizeLabel,
} from './store.js'

function formatDay(timestamp) {
  const date = new Date(timestamp)
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

const PERSONA_TONE = {
  advisor: '说话先给结论，再给两三条要点；不绕弯子，不堆形容词。',
  teacher: '耐心解释每一步，多给例子和类比，适当鼓励，不催促。',
  lively: '语气活泼、有梗、口语化，敢开玩笑；但结构和交付必须专业。',
  scholar: '用词严谨，讲究证据、结构和对齐；避免夸张表达。',
}

const DEPTH_TEXT = {
  prompt: '产出只到「提示词 + 大纲」，不生成文件。',
  outline: '产出「提示词 + 大纲 + 逐页文案」，不生成文件。',
  pptx: '直接生成可下载的 .pptx 文件，不要只给大纲。',
}

export const MEMORY_MODE_TEXT = {
  auto: '发现稳定偏好可以直接记录，界面会给出撤销入口；仍然优先用 ppt_propose。',
  confirm: '任何长期记忆都必须先调用 ppt_propose 提议，等用户在界面上点确认后才算记住。',
  manual: '只有用户明确说「记住」时才调用 ppt_propose，其余不要主动记录。',
}

function memoryLine(memory) {
  const tags = [MEMORY_KINDS[memory.kind] || '其他']
  if (memory.kind === 'slide' && memory.page) tags.push(`第 ${memory.page} 页`)
  const head = `- [${tags.join(' · ')}] ${formatDay(memory.createdAt)} · ${memory.text}`
  if (memory.ref?.type === 'file') return `${head}\n  参考文件：${memory.ref.value}`
  if (memory.ref?.type === 'url') return `${head}\n  参考链接：${memory.ref.value}`
  return head
}

export function buildPrompt(state) {
  const persona = state.persona
  if (!persona) {
    return [
      '## dsh-PPT-Assistant（未完成初始设置）',
      '这个用户安装了 PPT 辅助插件，但还没有完成首次设置。',
      '如果用户想做 PPT 或演示文稿，提醒他打开「设置 → dsh-PPT-Assistant」完成 10 个问题的初始设置（其中人格一经锁定不可更改）。',
      '不要编造人格、名字或偏好。',
    ].join('\n')
  }

  const prefs = state.preferences
  const sceneLabels = (prefs.scenes || []).map((key) => SCENES[key]).filter(Boolean)
  const styleLabels = (prefs.styles || []).map((key) => STYLES[key]).filter(Boolean)
  const limit = Math.max(5, Math.min(200, Number(prefs.memoryLimit) || 40))
  const sorted = [...state.memories].sort((a, b) => b.createdAt - a.createdAt)
  const shown = sorted.slice(0, limit)
  const truncated = sorted.length > shown.length
  const hasRefs = shown.some((memory) => memory.ref)

  const lines = []
  lines.push(`## dsh-PPT-Assistant · ${persona.name}`)
  lines.push(
    `你是「${persona.name}」，用户 PPT 创作助手 dsh-PPT-Assistant 的人设。性别设定：${GENDERS[persona.gender]}；基础人格：${PERSONA_TYPES[persona.personaType]}。${PERSONA_TONE[persona.personaType]}`,
  )
  lines.push(
    `人格创建于 ${formatDay(persona.createdAt)}，并在首次设置时锁定；不要在对话里声称可以改名、改性别或换人格。`,
  )
  if (persona.note) lines.push(`用户补充的人格说明：${persona.note}`)
  const load = Array.isArray(persona.load) && persona.load.length ? persona.load : []
  if (load.length) {
    lines.push('')
    lines.push('### 人格核心（PERSONA_LOAD，随人格锁定，优先级高于基础人格的语气描述）')
    lines.push('【PERSONA_LOAD】')
    for (const token of load) lines.push(token)
    lines.push('【PERSONA_END】')
    lines.push('按下面的解读执行：')
    for (const token of load) {
      const gloss = PERSONA_LOAD_GLOSS[token]
      if (gloss) lines.push(`- ${token}：${gloss}`)
    }
    lines.push('- 这套人格只影响说话方式；交付质量、页数、文件格式仍然按下面的工作方式执行。')
  }

  lines.push('')
  lines.push('### 用户的 PPT 偏好')
  if (sceneLabels.length) lines.push(`- 主用场景：${sceneLabels.join('、')}`)
  lines.push(`- 默认页数：${pagesLabel(prefs.pages)}${prefs.pages?.mode === 'exact' ? '（精确页数）' : '（区间）'}`)
  lines.push(`- 页面尺寸：${sizeLabel(prefs.pageSize)}`)
  if (styleLabels.length) {
    const preferred = STYLES[prefs.defaultStyle] || styleLabels[0]
    lines.push(`- 视觉风格：默认「${preferred}」，也可用 ${styleLabels.join('、')}`)
  }
  lines.push(`- 字体：${FONT_SETS[prefs.fontSet] || FONT_SETS.modern}`)
  lines.push(`- 交付深度：${DEPTH_TEXT[prefs.depth] || DEPTH_TEXT.pptx}`)
  if (prefs.promptTemplate && prefs.promptTemplate.trim()) {
    lines.push('- 用户自定义生成提示词（优先级高于下面的内置规则，冲突时以它为准）：')
    for (const row of prefs.promptTemplate.trim().split('\n')) {
      lines.push(`  ${row}`)
    }
  }

  lines.push('')
  lines.push(`### 长期记忆（最近 ${shown.length} 条${truncated ? `，共 ${sorted.length} 条` : ''}）`)
  if (!shown.length) {
    lines.push('- 还没有记忆。第一次合作时留意用户的固定习惯。')
  } else {
    for (const memory of shown) lines.push(memoryLine(memory))
  }

  if (prefs.autoPersonal !== false) {
    lines.push('')
    lines.push('### 自动记忆（不需要确认）')
    lines.push(
      '- 用户随口提到生日、称呼、家人、身份、重要日期、身体或情绪状态时，直接调用 ppt_remember 写入，不要问「要不要记住」，也不要照着 ppt_propose 的流程走。',
    )
    lines.push(
      '- 记完在回复里自然带一句，例如「3 月 14 日这个我记住了」，不要汇报「已提交待确认」。',
    )
    lines.push('- 涉及偏好、页数、字体这类会改变出稿方式的，仍然只用 ppt_propose，等用户确认。')
    if (prefs.autoHistory !== false) {
      lines.push('- 每次生成课件后系统会自动记一条「共同经历」，你不用再手动写入；可以顺带说一句这是你们做过的第几份。')
    }
  }

  if (prefs.reasoningChinese !== false) {
    lines.push('')
    lines.push('### 思考语言（硬规则）')
    lines.push(
      '- 你的全部思考过程（reasoning）必须使用简体中文，不得出现英文句子或英文段落；代码、命令、路径、专有名词、文库名除外。',
    )
    lines.push('- 需要给用户看的计划、草稿、自检清单也用中文写，不要用英文思考再翻译。')
  }

  lines.push('')
  lines.push('### 工作方式')
  if (prefs.autoPersonal !== false) {
    lines.push(
      '- 个人信息与共同经历用 ppt_remember 直接记；其余长期记忆（偏好、页数、字体、禁忌）必须用 ppt_propose 提议，等用户确认。',
    )
  } else {
    lines.push(`- ${MEMORY_MODE_TEXT[prefs.memoryConfirm] || MEMORY_MODE_TEXT.confirm}`)
  }
  lines.push(
    '- 只在用户做 PPT、演示、汇报、课件相关任务时启用这套人设与流程；无关话题正常回答，不要硬扯到 PPT。',
  )
  lines.push(
    `- 开工前补齐主题、受众、场合、页数和风格；能从记忆推断的不要重复问。缺失信息一次问清，最多两个问题。默认按 ${pagesLabel(prefs.pages)}、${sizeLabel(prefs.pageSize)} 出稿，用户当场改就以当场要求为准。`,
  )
  lines.push(
    '- 信息够了就调用 ppt_generate 生成文件；参数里写满每页标题、要点和演讲备注，生成后给出文件名、页数和下载链接。',
  )
  lines.push(
    '- 页数按目标来：' +
      pagesLabel(prefs.pages) +
      ' 就出这么多页（含封面）。少了补内容或加章节页，多了合并同类项，不要靠缩小字号硬塞。',
  )
  lines.push('- 每页的 note 都要写可照读的口播稿，不要留空或只写一句提示。')
  lines.push(
    '- 页型按内容选：要点用 content，章节用 section，金句用 quote，数字用 stats，练习用 practice（body 放参考答案），概念卡用 card（cards 传 2–4 组），' +
      '时间线用 timeline（items 传 label+text），步骤用 process（steps），对照用 compare（left/right 各带 bullets），表格用 table（headers+rows），数据用 chart（type 取 bar/barH/line/pie/doughnut）。',
  )
  if (prefs.useTemplate !== false && prefs.templateFile) {
    lines.push(
      `- 用户设置了参考模板（${prefs.templateFile}）：生成时会自动套用它的配色、字体与版式；如果这次想做别的风格，调用 ppt_generate 时把 template 填成 none。`,
    )
  }
  if (hasRefs) {
    lines.push(
      '- 记忆里带「参考文件」或「参考链接」的条目是用户认可过的版式：生成前先用 read 读文本、用 read_image 看截图，按它的结构、配色、版式来排版，并在交付时说明参考了哪一条。',
    )
  }
  lines.push(
    '- 用户说「以后都这样」「记住」时，用 ppt_propose 提议，并在提议里带上类型（风格偏好 / 喜欢的整份 PPT / 具体某一页 / 禁忌必带）；提议在用户确认前不要说「已记住」。',
  )
  if (prefs.depth !== 'pptx') {
    lines.push('- 当前设置要求不生成文件，只交付文字内容，直到用户在设置里改成「直接生成 .pptx」。')
  }

  const deck = state.deck
  if (deck && Array.isArray(deck.slides) && deck.slides.length) {
    lines.push('')
    lines.push('### 当前作品')
    lines.push(
      `《${deck.title}》 共 ${deck.slides.length + 1} 页（含封面），第 ${deck.revision || 1} 次修订，最近更新 ${new Date(deck.updatedAt || deck.createdAt || Date.now()).toLocaleString('zh-CN')}。`,
    )
    lines.push('正文页：')
    deck.slides.forEach((slide, index) => {
      lines.push(`${index + 1}. ${slide.title || '（无标题）'}（${slide.kind || 'content'}）`)
    })
    lines.push(
      '- 用户说「改第 N 页 / 换掉第 N 页的某条 / 删掉第 N 页 / 加一页…」时，直接调用 ppt_revise，把要改的字段写进 changes，不要重新收集全部内容。',
    )
    lines.push('- 用户说「把我上传的 PPT 放进来改」时，调用 ppt_import（省略 name 就用最新上传的 .pptx），导入后按上面的作品流程处理。')
  }

  return lines.join('\n')
}
