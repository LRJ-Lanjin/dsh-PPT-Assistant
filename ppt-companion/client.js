window.__ModuleLoader__.load({
  id: '@local/dsh-ppt-assistant',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useMemo, useRef } = React

    const NS = 'ppt-companion'
    const APP_VERSION = '0.5.2'
    const API = '/api/ppt-companion'

    const SCENE_LABELS = {
      teaching: '教学课件',
      report: '工作汇报',
      proposal: '商业提案',
      launch: '产品发布',
      academic: '学术答辩',
    }
    const STYLE_LABELS = {
      business: '商务稳重',
      academic: '学术严谨',
      tech: '科技深色',
      minimal: '简约留白',
      playful: '活泼插画',
    }
    const PERSONA_LABELS = {
      advisor: '专业顾问型',
      teacher: '温柔老师型',
      lively: '活泼搭档型',
      scholar: '严谨学者型',
    }
    const PERSONA_HINTS = {
      advisor: '先给结论和结构，再给理由，少废话。',
      teacher: '耐心解释、鼓励式引导，适合教学。',
      lively: '有梗、口语化、脑洞多，结构和交付仍然专业。',
      scholar: '逻辑严密、重证据与规范，适合答辩和提案。',
    }
    const GENDER_LABELS = { female: '女', male: '男', neutral: '中性' }
    const DEPTH_OPTIONS = [
      ['prompt', '只要提示词', '整理成高质量提示词，交给别的工具。'],
      ['outline', '提示词 + 大纲 + 逐页文案', '内容全给齐，你自己套模板。'],
      ['pptx', '直接生成可下载的 .pptx', '一键出成品文件，可以再改。'],
    ]
    const MEMORY_OPTIONS = [
      ['auto', '自动记住，记错可撤销', '从对话里提取偏好，界面上给撤销入口。'],
      ['confirm', '每次保存前问我一次', '更可控，但要多点一次确认。'],
      ['manual', '只在我明确说“记住”时保存', '完全手动。'],
    ]

    const L = {
      zh: {
        nav: 'dsh-PPT-Assistant',
        pageTitle: 'dsh-PPT-Assistant',
        pageSub: 'dsh-PPT-Assistant · 锁定人格 · 长期记忆 · 偏好提示词，一句话产出 .pptx。',
        loading: '正在读取…',
        tabs: { persona: '人格', memory: '记忆', deck: '作品', prefs: '偏好', guide: '指南', settings: '设置' },
        deck: {
          title: '当前作品',
          empty: '把你自己做好的 .pptx 放进来，就能逐页修改；也可以先在对话里让我生成一份。',
          importHint: '从已上传的 .pptx 里选一个，导入后每页都能改',
          importHintReplace: '导入另一个 .pptx 会替换当前作品（原文件不受影响）',
          importNone: '先在「记忆」页上传一个 .pptx',
          importEmpty: '还没有上传 .pptx，去「记忆」页上传一个吧',
          importGo: '导入',
          importReplace: '导入替换',
          imported: '已导入，可以在下面逐页修改',
          addPage: '新增一页',
          added: '已新增一页',
          newPageTitle: '新增页',
          pages: '页面',
          revision: '第 {n} 版',
          meta: '共 {pages} 页（含封面） · 最近更新 {time}',
          edit: '编辑',
          collapse: '收起',
          delete: '删除',
          deleteConfirm: '确认删除',
          deleteCancel: '取消',
          deleted: '已删除该页并重新生成',
          untitled: '（无标题）',
          fieldKind: '页型',
          fieldTitle: '标题',
          importRefresh: '刷新',
          fieldBullets: '要点（每行一条）',
          fieldExtra: '其它字段（JSON，可改表格/图表/卡片等）',
          fieldNote: '演讲备注',
          save: '保存并重新生成',
          cancel: '取消',
          saved: '已更新并重新生成',
          jsonError: '“其它字段”不是合法 JSON',
        },
        wizardTitle: '初始设置 · 第 {n} / {total} 题',
        welcomeTitle: '先认识一下',
        welcomeBody:
          '接下来 {total} 个问题会决定我是谁，以及怎么做 PPT。其中名字、性别、基础人格在完成后锁定，不能修改；创建日期会自动记录。中途可以退出，之后在设置里继续。',
        start: '开始设置',
        next: '下一题',
        prev: '上一题',
        toReview: '看一眼摘要',
        reviewTitle: '确认并锁定人格',
        reviewWarn: '人格一经锁定不可更改。创建日期会记录为今天。',
        lock: '锁定并开始',
        back: '返回修改',
        q: {
          name: '你希望我叫什么名字？',
          nameHint: '1–24 个字，锁定后不能改；下面顺手选个头像。',
          gender: '性别设定？',
          genderHint: '只影响说话语气，锁定后不能改。',
          persona: '基础人格？',
          personaHint: '决定我的表达风格，锁定后不能改。',
          userType: '你更接近哪种身份？',
          userTypeHint: '只用于称呼和展示，不影响出稿；之后可改。',
          scenes: '主要用我做什么类型的 PPT？',
          scenesHint: '可多选，之后在“偏好”里还能改。',
          spec: '默认页面规格和篇幅？',
          specHint: '每次生成会先用这套默认值，你临时说改也行。',
          styles: '偏好的视觉风格？',
          stylesHint: '可多选；星标那个会成为默认风格。',
          depth: '你希望我最终产出到哪一步？',
          depthHint: '随时可以在“偏好”里改。',
          memory: '我怎么记住你的偏好？',
          memoryHint: '决定我保存长期记忆前要不要先问你。',
          prompt: '有没有一句“永远记住”的话？',
          promptHint: '可留空。会写进每一次生成的提示词，优先级最高。',
        },
        defaultStyle: '默认风格',
        tagPending: '未锁定',
        personaCard: { created: '创建于', locked: '已锁定', memories: '记忆', memoriesValue: '{n} 条', fingerprint: '人格指纹', load: '人格核心代码', loadHint: '随人格锁定，不可修改' },
        personaNote: '名字、性别、基础人格在创建时锁定，不能修改；头像和用户类型随时可换。',
        avatar: { change: '换头像', upload: '上传图片', reset: '用名字首字', preset: '选一个', pick: '选个头像（可跳过）', label: '头像', uploading: '上传中…', changed: '头像已更新' },
        userType: { label: '用户类型', hint: '只用于展示和称呼，不影响出稿' },
        memory: {
          pending: '待你确认',
          pendingEmpty: '没有待确认的内容。',
          confirm: '确认记住',
          dismiss: '忽略',
          addTitle: '手动记一条',
          addPlaceholder: '例如：给领导汇报时用蓝灰配色，一页不超过 5 行。',
          save: '保存记忆',
          empty: '还没有记忆。对话里说“以后都这样”时，我会先征求你同意。',
          delete: '删除',
          deleteConfirm: '确认删除',
          deleteCancel: '取消',
          listTitle: '记忆列表',
          filterAll: '全部类型',
          pageNo: '第几页',
          pageNeeded: '“具体某一页”要填页码',
          deleteConfirm: '确认删除',
          deleteCancel: '取消',
          pageTag: '第 {n} 页',
          ref: '参考',
          refFile: '上传文件',
          refUrl: '填链接',
          refNone: '不附加',
          upload: '选择文件',
          uploading: '上传中…',
          uploadHint: '支持 .pptx 与 png/jpg',
          uploaded: '已上传',
          deckPlaceholder: '例如：Q3 复盘那份的章节页很好，照那个结构做',
          count: '共 {n} 条',
          fromChat: '来自对话',
          fromManual: '手动添加',
          fromAuto: '自动记录',
          autoBadge: '自动',
        },
        pages: { range: '区间', exact: '精确页数', min: '最少', max: '最多', count: '总页数', rangeValue: '{min}–{max} 页', exactValue: '{n} 页' },
        prefs: {
          scenes: '主用场景',
          spec: '页面规格',
          pages: '页数',
          pagesHint: '区间适合先出大纲，精确适合直接交稿。',
          size: '页面尺寸',
          sizeHint: '预设之外可选自定义，填厘米。',
          width: '宽',
          height: '高',
          styles: '视觉风格',
          defaultStyle: '默认风格',
          depth: '交付深度',
          template: '参考模板',
          templateHint: '上传 .pptx 或图片，生成时套用它的配色、字体与版式',
          templateNone: '不使用模板',
          templateRefresh: '刷新',
          templateEmpty: '还没有模板文件，去「记忆」页上传 .pptx 或图片',
          templatePptx: 'PPTX 模板',
          templateImage: '图片取色',
          templateSize: '尺寸 {w}×{h} cm',
          templateFonts: '字体 {title} / {body}',
          templateLayout: '含版式结构',
          templateUse: '生成时套用这个模板',
          font: '字体方案',
          fontHint: '文学方案适合语文/文学课件：宋体标题 + 楷体引文。',
          reasoning: '中文思考',
          reasoningHint: '把「思考必须用中文」写进每一轮提示词。',
          autoPersonal: '自动记录个人信息',
          autoPersonalHint: '生日、称呼、家人这类随口提到的信息直接记，不再逐条确认。',
          autoHistory: '自动记录共同经历',
          autoHistoryHint: '每次生成课件后自动记一条，方便以后聊「上次那份」。',
          memoryMode: '记忆方式',
          limit: '注入条数',
          limitHint: '每次对话最多带多少条记忆进上下文（5–200）。',
          prompt: '自定义生成提示词',
          promptHint: '写在每次生成之前，冲突时以这里为准。',
          save: '保存偏好',
          saved: '已保存',
          dirty: '有未保存的修改',
          hint: '改完记得保存，下一条消息生效',
        },
        settings: {
          storage: '存储',
          dataDir: '数据目录',
          version: '存储格式',
          memoryCount: '记忆条数',
          pending: '待确认',
          promptPreview: '提示词预览',
          refresh: '刷新预览',
          history: '最近修改',
          historyEmpty: '还没有修改记录。',
          reset: '重置人格',
          resetHint: '会清空人格、记忆、偏好与待确认提议，不可恢复；输入当前人格名字才能执行。',
          resetPlaceholder: '输入「{name}」以确认',
          resetMismatch: '名字不一致，无法重置',
          resetReady: '已确认，可以重置',
          resetDone: '已重置，请重新完成初始设置',
          cancel: '取消',
          about: '关于本项目',
          aboutName: '项目',
          aboutBody: 'dsh-PPT-Assistant——把「锁定人格 + 长期记忆 + 偏好提示词」接到 DeepSeek Harness 上的本地插件。',
          aboutVersion: '版本',
          aboutAuthor: '项目',
          aboutData: '数据',
          aboutDataValue: '本地 JSON，不上传任何服务器',
          aboutFeatures: '包含',
          aboutFeature1: '10 问初始设置 + 锁定人格（可换头像）',
          aboutFeature2: '六类记忆：风格 / 整份 / 单页 / 禁忌 / 个人信息 / 共同经历',
          aboutFeature3: '底部弹出的记忆确认面板',
          aboutFeature4: '直接生成可下载的 .pptx（5 套配色、3 种预设尺寸、自定义厘米）',
          aboutFeature5: '「PPT 制作」Agent 预设',
        },
        star: {
          line: '如果它帮你省下了备课的几个晚上，去 GitHub 点个 Star 就是最直接的支持；也欢迎提 Issue 告诉我哪里不好用。',
          button: '去 GitHub 点 Star',
        },
        field: {
          scenes: '场景',
          styles: '风格',
          pages: '页数',
          pageSize: '页面尺寸',
          defaultStyle: '默认风格',
          depth: '交付深度',
          memoryConfirm: '记忆方式',
          memoryLimit: '注入条数',
          promptTemplate: '生成提示词',
        },
        dock: { title: 'dsh-PPT-Assistant · 待确认', confirm: '记住', dismiss: '忽略', setup: '还没完成初始设置：打开 设置 → dsh-PPT-Assistant，用 10 个问题锁定人格。' },
        switch: { on: '开', off: '关' },
        guide: {
          title: '新手上路',
          intro: '跟着这五步走一遍，之后每次做课件都省事。',
          s1t: '设好人格',
          s1b: '在「人格」页确认名字、性别、基础人格，顺手换个头像。',
          s2t: '调好偏好',
          s2b: '页数、尺寸、字体、中文思考都在「偏好」页，改完点保存。',
          s3t: '去对话说需求',
          s3b: '直接说「做一份给初二学生的 10 页课件」，缺的信息我会先问一两个。',
          s4t: '确认记忆',
          s4b: '偏好类提议会从底部弹出，点「记住」才写入；生日这类个人信息会直接记。',
          s5t: '试试预设',
          s5b: '新会话顶部把预设切到「PPT 制作」，出稿会更聚焦。',
          faq: '常见问题',
          q1: '页数不对？',
          a1: '在「偏好 → 页数」改成区间或精确数字，生成时也可以直接说「12 页」。',
          q2: '下载不了？',
          a2: '文件存在数据目录的 files/ 下；链接需要登录状态，刷新页面再点。',
          q3: '人格能改吗？',
          a3: '不能。只能「重置人格」，需要输入当前名字确认，会清空记忆和偏好。',
          q4: '记忆记错了？',
          a4: '到「记忆」页按类型筛选，直接删除那一条即可。',
        },
        sheet: {
          title: '记忆确认',
          count: '{n} 条待确认',
          confirm: '记住',
          dismiss: '忽略',
          later: '稍后',
          confirmAll: '全部记住（{n}）',
          pill: '待确认记忆',
        },
        toast: { setup: '还没完成初始设置：打开 设置 → dsh-PPT-Assistant，用 10 个问题锁定人格。' },
        update: {
          title: '检查更新',
          hint: '点一下检查，GitHub 上的最新版本会显示在这里；当前 V{v}。',
          current: '当前 V{v}',
          check: '检查更新',
          checking: '检查中…',
          latest: '已是最新版本',
          available: '可更新到 V{v}',
          upToDate: '已是最新（V{v}）',
          yours: '当前版本 V{v}',
          notes: '更新内容',
          download: '打开下载页',
          versionRow: '当前 {current} → 最新 {latest}',
          published: '发布于 {date}',
          asset: '附件 {name}（{size} KB）',
          prerelease: '预发布',
        },
        saved: '已保存',
        error: '操作失败',
      },
      en: {
        nav: 'PPT Creative Partner',
        pageTitle: 'PPT Creative Partner',
        pageSub: 'Locked persona, long-term memory, preference-aware prompts, and one-sentence .pptx.',
        loading: 'Loading…',
        tabs: { persona: 'Persona', memory: 'Memory', deck: 'Deck', prefs: 'Preferences', guide: 'Guide', settings: 'Settings' },
        deck: {
          title: 'Current deck',
          empty: 'Drop in your own .pptx to edit page by page — or generate one in chat first.',
          importHint: 'Pick an uploaded .pptx to import and edit page by page',
          importHintReplace: 'Importing another .pptx replaces the current deck (original file untouched)',
          importNone: 'Upload a .pptx in Memory first',
          importEmpty: 'No .pptx uploaded yet — upload one in Memory',
          importGo: 'Import',
          importReplace: 'Import',
          imported: 'Imported — edit pages below',
          addPage: 'Add a page',
          added: 'Page added',
          newPageTitle: 'New page',
          pages: 'Pages',
          revision: 'Revision {n}',
          meta: '{pages} pages incl. cover · updated {time}',
          edit: 'Edit',
          collapse: 'Collapse',
          delete: 'Delete',
          deleteConfirm: 'Delete page',
          deleteCancel: 'Cancel',
          deleted: 'Page deleted and deck regenerated',
          untitled: '(untitled)',
          fieldKind: 'Page type',
          fieldTitle: 'Title',
          importRefresh: 'Refresh',
          fieldBullets: 'Bullets (one per line)',
          fieldExtra: 'Other fields (JSON: table / chart / cards…)',
          fieldNote: 'Speaker notes',
          save: 'Save and regenerate',
          cancel: 'Cancel',
          saved: 'Updated and regenerated',
          jsonError: '“Other fields” is not valid JSON',
        },
        wizardTitle: 'Setup · Question {n} / {total}',
        welcomeTitle: 'Let’s get acquainted',
        welcomeBody:
          '{total} questions decide who I am and how I build decks. Name, gender, and base persona lock once you finish; the creation date is recorded automatically. You can leave and resume later in Settings.',
        start: 'Start setup',
        next: 'Next',
        prev: 'Back',
        toReview: 'Review',
        reviewTitle: 'Confirm and lock persona',
        reviewWarn: 'The persona cannot be changed after locking. Today becomes the creation date.',
        lock: 'Lock and begin',
        back: 'Edit answers',
        q: {
          name: 'What should I be called?',
          nameHint: '1–24 characters, locked afterwards.',
          gender: 'Gender setting?',
          genderHint: 'Only affects tone of voice, locked afterwards.',
          persona: 'Base persona?',
          personaHint: 'Sets my voice, locked afterwards.',
          userType: 'Which best describes you?',
          userTypeHint: 'Used for greeting only; does not change output. Editable later.',
          scenes: 'Which decks do you mostly build?',
          scenesHint: 'Multi-select; editable later in Preferences.',
          spec: 'Default page size and length?',
          specHint: 'Used for every new deck unless you say otherwise.',
          styles: 'Preferred visual styles?',
          stylesHint: 'Multi-select; the starred one becomes the default.',
          depth: 'How far should I go?',
          depthHint: 'Changeable later in Preferences.',
          memory: 'How should I remember your preferences?',
          memoryHint: 'Decides whether I ask before saving long-term memory.',
          prompt: 'Anything I should always remember?',
          promptHint: 'Optional. Added to every generation prompt with top priority.',
        },
        defaultStyle: 'Default style',
        tagPending: 'Not set',
        personaCard: { created: 'Created', locked: 'Locked', memories: 'Memories', memoriesValue: '{n}', fingerprint: 'Fingerprint', load: 'Persona core', loadHint: 'Locked with the persona' },
        personaNote: 'Name, gender, and base persona are locked. Everything else stays editable in Preferences.',
        memory: {
          pending: 'Waiting for your confirmation',
          pendingEmpty: 'Nothing pending.',
          confirm: 'Remember it',
          dismiss: 'Ignore',
          addTitle: 'Add a memory manually',
          addPlaceholder: 'e.g. Blue-grey palette for leadership reviews, max 5 lines per slide.',
          save: 'Save memory',
          empty: 'No memories yet. When you say “do it this way from now on”, I ask first.',
          delete: 'Delete',
          deleteConfirm: 'Delete page',
          deleteCancel: 'Cancel',
          listTitle: 'Memories',
          filterAll: 'All types',
          pageNo: 'Page number',
          pageNeeded: 'Page number is required for a slide memory',
          deleteConfirm: 'Delete',
          deleteCancel: 'Cancel',
          pageTag: 'Page {n}',
          ref: 'Reference',
          refFile: 'Upload',
          refUrl: 'Link',
          refNone: 'None',
          upload: 'Choose file',
          uploading: 'Uploading…',
          uploadHint: 'pptx or png/jpg',
          uploaded: 'Uploaded',
          deckPlaceholder: 'e.g. The Q3 review deck structure works, keep it',
          count: '{n} total',
          fromChat: 'From chat',
          fromManual: 'Manual',
          fromAuto: 'Auto',
          autoBadge: 'auto',
        },
        pages: { range: 'Range', exact: 'Exact', min: 'Min', max: 'Max', count: 'Total', rangeValue: '{min}–{max} pages', exactValue: '{n} pages' },
        prefs: {
          scenes: 'Scenes',
          spec: 'Page setup',
          pages: 'Pages',
          pagesHint: 'Range suits early drafts; exact suits final delivery.',
          size: 'Slide size',
          sizeHint: 'Custom size takes centimetres.',
          width: 'W',
          height: 'H',
          styles: 'Visual styles',
          defaultStyle: 'Default style',
          depth: 'Deliverable',
          template: 'Reference template',
          templateHint: 'Upload a .pptx or image; its colors, fonts and layout are reused',
          templateNone: 'No template',
          templateRefresh: 'Refresh',
          templateEmpty: 'No template yet — upload a .pptx or image in Memory',
          templatePptx: 'PPTX template',
          templateImage: 'Colors from image',
          templateSize: 'Size {w}×{h} cm',
          templateFonts: 'Fonts {title} / {body}',
          templateLayout: 'layout included',
          templateUse: 'Apply this template when generating',
          font: 'Font set',
          fontHint: 'Literary suits Chinese-language decks: 宋体 headings, 楷体 quotes.',
          reasoning: 'Chinese reasoning',
          reasoningHint: 'Adds a hard rule that thinking must be in Simplified Chinese.',
          memoryMode: 'Memory mode',
          limit: 'Memories injected',
          limitHint: 'How many memories enter the prompt each turn (5–200).',
          prompt: 'Custom generation prompt',
          promptHint: 'Prepended to each generation; wins on conflict.',
          save: 'Save preferences',
          saved: 'Saved',
          dirty: 'Unsaved changes',
          hint: 'Save to apply on the next message',
        },
        settings: {
          storage: 'Storage',
          dataDir: 'Data directory',
          version: 'Storage format',
          memoryCount: 'Memories',
          pending: 'Pending',
          promptPreview: 'Prompt preview',
          refresh: 'Refresh preview',
          history: 'Recent changes',
          historyEmpty: 'No changes yet.',
          reset: 'Reset persona',
          resetHint: 'Clears persona, memories, preferences and pending items. Cannot be undone; type the current name to enable.',
          resetPlaceholder: 'Type "{name}" to confirm',
          resetMismatch: 'Name does not match',
          resetReady: 'Confirmed, ready to reset',
          resetDone: 'Reset done, please run setup again',
          cancel: 'Cancel',
          about: 'About this project',
          aboutName: 'Project',
          aboutBody:
            'dsh-PPT-Assistant turns a locked persona, long-term memory, and preference prompts into a local DeepSeek Harness plugin.',
          aboutVersion: 'Version',
          aboutData: 'Data',
          aboutDataValue: 'Local JSON, never uploaded',
          aboutFeatures: 'Includes',
          aboutFeature1: 'Nine-question setup with a locked persona (avatar changeable)',
          aboutFeature2: 'Six memory kinds: style / whole deck / slide / taboo / personal / history',
          aboutFeature3: 'A bottom sheet for confirming memories',
          aboutFeature4: 'Real .pptx output (5 palettes, 3 presets, custom centimetres)',
          aboutFeature5: 'A 制作 agent preset',
        },
        star: {
          line: 'If this saved you a few evenings, a GitHub star is the most direct way to support it — issues are welcome too.',
          button: 'Star on GitHub',
        },
        field: {
          scenes: 'Scenes',
          styles: 'Styles',
          pages: 'Pages',
          pageSize: 'Slide size',
          defaultStyle: 'Default style',
          depth: 'Deliverable',
          memoryConfirm: 'Memory mode',
          memoryLimit: 'Injected memories',
          promptTemplate: 'Prompt',
        },
        dock: { title: 'PPT Creative Partner · to confirm', confirm: 'Remember', dismiss: 'Ignore', setup: 'Setup is incomplete: open Settings → PPT Creative Partner and answer nine questions.' },
        switch: { on: 'On', off: 'Off' },
        sheet: {
          title: 'Confirm memory',
          count: '{n} pending',
          confirm: 'Remember',
          dismiss: 'Ignore',
          later: 'Later',
          confirmAll: 'Remember all ({n})',
          pill: 'Pending memories',
        },
        toast: { setup: 'Setup incomplete: open Settings → dsh-PPT-Assistant and answer nine questions.' },
        update: {
          title: 'Updates',
          hint: 'Run a check to compare against the version published on GitHub.',
          current: 'Current V{v}',
          check: 'Check for updates',
          checking: 'Checking…',
          latest: 'You are up to date',
          available: 'Update available: V{v}',
          upToDate: 'Up to date (V{v})',
          yours: 'Current version V{v}',
          notes: 'What changed',
          download: 'Open download page',
          versionRow: 'Current {current} → latest {latest}',
          published: 'Published {date}',
          asset: 'Asset {name} ({size} KB)',
          prerelease: 'Pre-release',
        },
        saved: 'Saved',
        error: 'Something went wrong',
      },
    }

    const Ctx = React.createContext(null)
    const useCtx = () => React.useContext(Ctx)

    function localeId(ctx) {
      try {
        const snapshot = ctx.locale?.getSnapshot?.() || ctx.locale?.getLocale?.()
        const id = snapshot?.id || snapshot?.locale || 'zh'
        return String(id)
      } catch {
        return 'zh'
      }
    }

    function useLang(ctx) {
      const [id, setId] = useState(() => localeId(ctx))
      useEffect(() => {
        if (!ctx.locale?.subscribe) return undefined
        const off = ctx.locale.subscribe(() => setId(localeId(ctx)))
        return () => {
          if (typeof off === 'function') off()
        }
      }, [ctx])
      const lang = id.toLowerCase().startsWith('zh') ? 'zh' : 'en'
      const t = useMemo(() => makeT(lang), [lang])
      return t
    }

    function makeT(lang) {
      const dict = L[lang] || L.zh
      const t = (key, vars) => {
        const parts = String(key).split('.')
        let value = dict
        for (const part of parts) value = value?.[part]
        if (value === undefined) {
          let fallback = L.zh
          for (const part of parts) fallback = fallback?.[part]
          value = fallback
        }
        if (typeof value !== 'string') return String(key)
        if (!vars) return value
        return value.replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? ''))
      }
      return t
    }

    async function api(path, body) {
      const init = body
        ? {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body),
          }
        : { headers: { accept: 'application/json' } }
      let response
      try {
        response = await fetch(API + path, init)
      } catch {
        throw new Error('连不上本地服务，刷新页面后再试')
      }
      let payload = {}
      try {
        payload = await response.json()
      } catch {
        payload = {}
      }
      if (!response.ok || !payload?.ok) {
        const status = response.status
        const fallback =
          status === 401 || status === 403
            ? '登录状态已失效，刷新页面后再试'
            : status === 413
              ? '内容太大，请压缩后再试'
              : status === 404
                ? '内容不存在或已被清理'
                : `请求失败（${status}）`
        throw new Error(payload?.error?.message || fallback)
      }
      return payload.data
    }

    function usePluginState() {
      const [state, setState] = useState(null)
      const [error, setError] = useState('')
      const [busy, setBusy] = useState(false)
      const load = React.useCallback(async () => {
        try {
          const data = await api('/state')
          setState(data)
          setError('')
          return data
        } catch (err) {
          setError(err.message || 'load failed')
          return null
        }
      }, [])
      useEffect(() => {
        load()
      }, [load])
      return { state, setState, error, setError, busy, setBusy, load }
    }

    function formatDay(timestamp) {
      if (!timestamp) return '—'
      const date = new Date(timestamp)
      const pad = (value) => String(value).padStart(2, '0')
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    }

    function formatValue(field, value, t) {
      if (field === 'scenes') {
        return (Array.isArray(value) ? value : []).map((item) => SCENE_LABELS[item] || item).join('、') || '—'
      }
      if (field === 'styles') {
        return (Array.isArray(value) ? value : []).map((item) => STYLE_LABELS[item] || item).join('、') || '—'
      }
      if (field === 'pages') return pagesText(value, t || makeT('zh'))
      if (field === 'pageSize') return sizeText(value)
      if (field === 'defaultStyle') return STYLE_LABELS[value] || value
      if (field === 'depth') return (DEPTH_OPTIONS.find((item) => item[0] === value) || [])[1] || value
      if (field === 'memoryConfirm') return (MEMORY_OPTIONS.find((item) => item[0] === value) || [])[1] || value
      if (field === 'promptTemplate') return String(value || '').slice(0, 40) || '（空）'
      return String(value)
    }

    const CSS = `
.pptc-root,.pptc-overlay{
  --pptc-glass:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 72%,transparent);
  --pptc-glass-strong:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 88%,transparent);
  --pptc-edge:color-mix(in srgb,var(--dsw-alias-border-l1) 85%,transparent);
  --pptc-hi:color-mix(in srgb,#fff 40%,transparent);
  --pptc-lo:color-mix(in srgb,#000 9%,transparent);
  --pptc-shadow:0 20px 44px -30px color-mix(in srgb,#000 60%,transparent);
}
.pptc-root{position:relative;min-height:100%;box-sizing:border-box;padding:22px 26px 56px;color:var(--dsw-alias-label-primary);font-size:13px;line-height:1.6;isolation:isolate}
.pptc-root::before{content:"";position:absolute;top:-40px;left:-16px;right:-16px;height:300px;z-index:-1;pointer-events:none;border-radius:40px;opacity:.55;
  background:radial-gradient(58% 62% at 20% 0%,color-mix(in srgb,var(--dsw-alias-brand-primary) 16%,transparent),transparent 70%),
             radial-gradient(46% 58% at 84% 10%,color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent),transparent 72%)}
.pptc-inner{max-width:780px;margin:0 auto}
.pptc-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:14px 16px;border-radius:16px;background:var(--pptc-glass);border:1px solid var(--pptc-edge);backdrop-filter:blur(16px) saturate(1.25);-webkit-backdrop-filter:blur(16px) saturate(1.25);box-shadow:inset 0 1px 0 var(--pptc-hi),var(--pptc-shadow)}
.pptc-title{font-size:19px;font-weight:600;letter-spacing:.2px}
.pptc-sub{color:var(--dsw-alias-label-secondary);margin-top:4px}
.pptc-tag{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;border:1px solid var(--pptc-edge);background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 60%,transparent);color:var(--dsw-alias-label-secondary);font-size:12px;white-space:nowrap;box-shadow:inset 0 1px 0 var(--pptc-hi)}
.pptc-tag[data-locked="true"]{color:var(--dsw-alias-state-success-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 40%,transparent)}
.pptc-tabs{display:flex;gap:4px;margin:16px 0 14px;padding:4px;border-radius:12px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 68%,transparent);border:1px solid var(--pptc-edge);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);overflow-x:auto;scrollbar-width:none}
.pptc-tabs::-webkit-scrollbar{display:none}
.pptc-tab{appearance:none;border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;padding:7px 12px;cursor:pointer;border-radius:9px;white-space:nowrap;transition:background .15s,color .15s,box-shadow .15s}
.pptc-tab:hover{color:var(--dsw-alias-label-primary)}
.pptc-tab[data-on="true"]{color:var(--dsw-alias-label-primary);font-weight:600;background:var(--pptc-glass-strong);box-shadow:inset 0 1px 0 var(--pptc-hi),0 8px 18px -14px color-mix(in srgb,#000 65%,transparent)}
.pptc-card{position:relative;border-radius:16px;padding:16px;background:var(--pptc-glass);border:1px solid var(--pptc-edge);backdrop-filter:blur(18px) saturate(1.3);-webkit-backdrop-filter:blur(18px) saturate(1.3);box-shadow:inset 0 1px 0 var(--pptc-hi),inset 0 -1px 0 var(--pptc-lo),var(--pptc-shadow);transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease}
.pptc-card::after{content:"";position:absolute;inset:0;border-radius:inherit;z-index:0;pointer-events:none;background:linear-gradient(145deg,color-mix(in srgb,#fff 15%,transparent),transparent 34%,transparent 68%,color-mix(in srgb,#000 6%,transparent))}
.pptc-card > *{position:relative;z-index:1}
.pptc-card + .pptc-card{margin-top:12px}
.pptc-card.pptc-tilt:hover{transform:perspective(1000px) rotateX(1.2deg) translateY(-2px);box-shadow:inset 0 1px 0 var(--pptc-hi),inset 0 -1px 0 var(--pptc-lo),0 26px 52px -30px color-mix(in srgb,#000 65%,transparent)}
.pptc-cardhead{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
.pptc-cardtitle{font-weight:600}
.pptc-muted{color:var(--dsw-alias-label-secondary)}
.pptc-btn{appearance:none;font:inherit;border:1px solid var(--pptc-edge);background:linear-gradient(180deg,color-mix(in srgb,#fff 12%,transparent),transparent 60%),var(--pptc-glass-strong);color:var(--dsw-alias-label-primary);border-radius:10px;padding:6px 14px;cursor:pointer;box-shadow:inset 0 1px 0 var(--pptc-hi),0 1px 2px color-mix(in srgb,#000 10%,transparent);transition:transform .12s ease,border-color .15s,box-shadow .15s}
.pptc-btn:hover:not(:disabled){border-color:var(--dsw-alias-brand-primary);transform:translateY(-1px)}
.pptc-btn:active:not(:disabled){transform:translateY(0);box-shadow:inset 0 1px 2px color-mix(in srgb,#000 18%,transparent)}
.pptc-btn:disabled{opacity:.45;cursor:not-allowed}
.pptc-btn-primary{background:linear-gradient(180deg,color-mix(in srgb,#fff 24%,transparent),transparent 62%),var(--dsw-alias-brand-primary);border-color:var(--dsw-alias-brand-primary);color:#fff;box-shadow:inset 0 1px 0 color-mix(in srgb,#fff 45%,transparent),0 10px 22px -12px var(--dsw-alias-brand-primary)}
.pptc-btn-primary:hover:not(:disabled){filter:brightness(1.05)}
.pptc-btn-danger{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 30%,var(--pptc-edge))}
.pptc-btn-danger:hover:not(:disabled){border-color:var(--dsw-alias-state-error-primary)}
.pptc-btn-ghost{background:transparent;border-color:transparent;box-shadow:none;color:var(--dsw-alias-label-secondary);padding:6px 8px}
.pptc-btn-ghost:hover:not(:disabled){color:var(--dsw-alias-label-primary);border-color:transparent;transform:none}
.pptc-input,.pptc-textarea{box-sizing:border-box;width:100%;font:inherit;color:var(--dsw-alias-label-primary);background:color-mix(in srgb,var(--dsw-alias-bg-base) 78%,transparent);border:1px solid var(--pptc-edge);border-radius:10px;padding:8px 11px;outline:none;box-shadow:inset 0 1px 2px color-mix(in srgb,#000 8%,transparent);transition:border-color .15s,box-shadow .15s}
.pptc-input:focus,.pptc-textarea:focus{border-color:var(--dsw-alias-brand-primary);box-shadow:inset 0 1px 2px color-mix(in srgb,#000 8%,transparent),0 0 0 3px color-mix(in srgb,var(--dsw-alias-brand-primary) 16%,transparent)}
.pptc-textarea{min-height:92px;resize:vertical;line-height:1.7}
.pptc-chips{display:flex;flex-wrap:wrap;gap:8px}
.pptc-chip{appearance:none;font:inherit;border:1px solid var(--pptc-edge);background:linear-gradient(180deg,color-mix(in srgb,#fff 10%,transparent),transparent 60%),color-mix(in srgb,var(--dsw-alias-bg-layer-1) 55%,transparent);color:var(--dsw-alias-label-secondary);border-radius:999px;padding:6px 14px;cursor:pointer;box-shadow:inset 0 1px 0 var(--pptc-hi);transition:transform .12s,border-color .15s,color .15s,background .15s}
.pptc-chip:hover{color:var(--dsw-alias-label-primary);transform:translateY(-1px)}
.pptc-chip[data-on="true"]{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary);background:linear-gradient(180deg,color-mix(in srgb,#fff 20%,transparent),transparent 60%),color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent);box-shadow:inset 0 1px 0 var(--pptc-hi),0 8px 16px -14px var(--dsw-alias-brand-primary)}
.pptc-option{display:flex;gap:10px;align-items:flex-start;width:100%;box-sizing:border-box;text-align:left;font:inherit;padding:11px 13px;border-radius:12px;border:1px solid var(--pptc-edge);background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 45%,transparent);color:inherit;cursor:pointer;box-shadow:inset 0 1px 0 var(--pptc-hi);transition:transform .12s,border-color .15s,background .15s}
.pptc-option:hover{border-color:var(--dsw-alias-border-l2);transform:translateY(-1px)}
.pptc-option[data-on="true"]{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent)}
.pptc-option + .pptc-option{margin-top:8px}
.pptc-dot{flex:0 0 auto;width:14px;height:14px;border-radius:50%;border:1.5px solid var(--dsw-alias-border-l2);margin-top:3px;position:relative}
.pptc-option[data-on="true"] .pptc-dot{border-color:var(--dsw-alias-brand-primary)}
.pptc-option[data-on="true"] .pptc-dot::after{content:"";position:absolute;inset:2px;border-radius:50%;background:var(--dsw-alias-brand-primary)}
.pptc-optionLabel{font-weight:500}
.pptc-optionDesc{color:var(--dsw-alias-label-secondary);font-size:12px;margin-top:2px}
.pptc-row{display:flex;align-items:center;gap:10px}
.pptc-rowwrap{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.pptc-label{font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary);letter-spacing:.2px}
.pptc-field + .pptc-field{margin-top:18px}
.pptc-fieldhead{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:8px}
.pptc-banner{padding:10px 12px;border-radius:12px;border:1px solid var(--pptc-edge);background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 65%,transparent);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.6;box-shadow:inset 0 1px 0 var(--pptc-hi)}
.pptc-banner[data-kind="error"]{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 35%,transparent)}
.pptc-banner[data-kind="warn"]{color:var(--dsw-alias-state-warn-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 35%,transparent)}
.pptc-list{display:flex;flex-direction:column;gap:8px}
.pptc-item{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border-radius:12px;border:1px solid var(--pptc-edge);background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 55%,transparent);transition:border-color .15s,transform .12s}
.pptc-item:hover{border-color:var(--dsw-alias-border-l2)}
.pptc-itemBody{flex:1;min-width:0}
.pptc-item[data-stack="true"]{flex-direction:column;align-items:stretch}
.pptc-itemActions{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
.pptc-itemText{white-space:pre-wrap;word-break:break-word}
.pptc-itemMeta{color:var(--dsw-alias-label-secondary);font-size:11.5px;margin-top:4px;display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.pptc-avatar{flex:0 0 auto;width:52px;height:52px;border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:600;color:#fff;background:radial-gradient(120% 120% at 30% 18%,color-mix(in srgb,#fff 42%,transparent),transparent 58%),linear-gradient(160deg,var(--dsw-alias-brand-primary),color-mix(in srgb,var(--dsw-alias-brand-primary) 55%,#000));box-shadow:inset 0 1px 0 color-mix(in srgb,#fff 55%,transparent),0 12px 24px -16px var(--dsw-alias-brand-primary)}
.pptc-kv{display:grid;grid-template-columns:88px 1fr;gap:6px 12px;margin-top:12px}
.pptc-kv dt{color:var(--dsw-alias-label-secondary)}
.pptc-kv dd{margin:0}
.pptc-progress{display:flex;align-items:center;gap:10px;margin-bottom:14px}
.pptc-dots{display:flex;gap:5px}
.pptc-dotmark{width:7px;height:7px;border-radius:50%;background:var(--dsw-alias-border-l2)}
.pptc-dotmark[data-state="done"]{background:var(--dsw-alias-brand-primary)}
.pptc-dotmark[data-state="now"]{background:var(--dsw-alias-brand-primary);box-shadow:0 0 0 3px color-mix(in srgb,var(--dsw-alias-brand-primary) 20%,transparent)}
.pptc-wizardFoot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:16px}
.pptc-preview{white-space:pre-wrap;word-break:break-word;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;line-height:1.7;background:color-mix(in srgb,var(--dsw-alias-bg-base) 75%,transparent);border:1px solid var(--pptc-edge);border-radius:12px;padding:12px;max-height:320px;overflow:auto;margin:0;box-shadow:inset 0 1px 2px color-mix(in srgb,#000 8%,transparent)}
.pptc-mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;word-break:break-all}
.pptc-numbox{display:inline-flex;flex-direction:column;gap:4px}
.pptc-numboxRow{display:flex;align-items:center;gap:6px}
.pptc-fieldlabel{font-size:12px;color:var(--dsw-alias-label-secondary)}
.pptc-inputSm{width:84px}
.pptc-badge{display:inline-flex;align-items:center;padding:1px 8px;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 70%,transparent);border:1px solid var(--pptc-edge);color:var(--dsw-alias-label-secondary);font-size:11px;white-space:nowrap}
.pptc-link{color:var(--dsw-alias-brand-primary);text-decoration:none;border-bottom:1px dashed color-mix(in srgb,var(--dsw-alias-brand-primary) 40%,transparent);font-size:12px;word-break:break-all}
.pptc-link:hover{opacity:.8}
.pptc-refRow{display:flex;align-items:center;gap:10px;margin-top:10px;flex-wrap:wrap}
.pptc-savebar{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;padding:8px 12px;border-radius:12px;border:1px solid var(--pptc-edge);background:var(--pptc-glass);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);box-shadow:inset 0 1px 0 var(--pptc-hi),var(--pptc-shadow)}
.pptc-statRow{display:flex;gap:14px;flex-wrap:wrap;margin-top:8px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.pptc-stat{display:inline-flex;align-items:center;gap:4px}
.pptc-pageNoRow{display:flex;align-items:flex-end;gap:10px;flex-wrap:wrap;margin-bottom:10px}
.pptc-hint{font-size:12px;color:var(--dsw-alias-state-warn-primary);padding-bottom:6px}
.pptc-empty{padding:18px 14px;border:1px dashed var(--dsw-alias-border-l2);border-radius:12px;color:var(--dsw-alias-label-secondary);font-size:12.5px;text-align:center;background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 35%,transparent)}
.pptc-switch{display:inline-flex;align-items:center;gap:8px;appearance:none;font:inherit;border:1px solid var(--pptc-edge);border-radius:999px;padding:4px 12px 4px 5px;cursor:pointer;background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 60%,transparent);color:var(--dsw-alias-label-secondary);box-shadow:inset 0 1px 2px color-mix(in srgb,#000 10%,transparent)}
.pptc-switch .pptc-knob{width:22px;height:22px;border-radius:50%;background:linear-gradient(180deg,color-mix(in srgb,#fff 35%,transparent),transparent 60%),color-mix(in srgb,var(--dsw-alias-label-primary) 25%,transparent);box-shadow:0 2px 6px -2px color-mix(in srgb,#000 50%,transparent),inset 0 1px 0 color-mix(in srgb,#fff 50%,transparent);transition:transform .18s,background .18s}
.pptc-switch[data-on="true"]{color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 45%,transparent);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,transparent)}
.pptc-switch[data-on="true"] .pptc-knob{background:linear-gradient(180deg,color-mix(in srgb,#fff 40%,transparent),transparent 60%),var(--dsw-alias-brand-primary)}
.pptc-overlay{pointer-events:none}
.pptc-backdrop{position:fixed;inset:0;z-index:60;pointer-events:auto;background:color-mix(in srgb,#000 32%,transparent);backdrop-filter:blur(3px);-webkit-backdrop-filter:blur(3px);animation:pptc-fade .18s ease}
.pptc-sheetWrap{position:fixed;left:0;right:0;bottom:0;z-index:61;display:flex;justify-content:center;padding:0 12px 14px;pointer-events:none}
.pptc-sheet{pointer-events:auto;width:100%;max-width:560px;border-radius:18px;padding:10px 14px 14px;background:var(--pptc-glass-strong);border:1px solid var(--pptc-edge);backdrop-filter:blur(24px) saturate(1.4);-webkit-backdrop-filter:blur(24px) saturate(1.4);box-shadow:inset 0 1px 0 var(--pptc-hi),inset 0 -1px 0 var(--pptc-lo),0 30px 60px -30px color-mix(in srgb,#000 70%,transparent);animation:pptc-sheet-in .24s cubic-bezier(.2,.8,.2,1)}
.pptc-grip{width:38px;height:4px;border-radius:99px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 18%,transparent);margin:2px auto 10px}
.pptc-sheetHead{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}
.pptc-sheetTitle{font-weight:600}
.pptc-sheetList{display:flex;flex-direction:column;gap:8px;max-height:46vh;overflow:auto}
.pptc-sheetItem{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border-radius:12px;border:1px solid var(--pptc-edge);background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 55%,transparent)}
.pptc-sheetActions{display:flex;gap:8px;justify-content:flex-end}
.pptc-sheetFoot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px}
.pptc-pill{position:fixed;right:16px;bottom:18px;z-index:59;pointer-events:auto;display:inline-flex;align-items:center;gap:8px;padding:9px 14px;border-radius:999px;font:inherit;font-size:12.5px;cursor:pointer;color:var(--dsw-alias-label-primary);background:var(--pptc-glass-strong);border:1px solid var(--pptc-edge);backdrop-filter:blur(18px) saturate(1.3);-webkit-backdrop-filter:blur(18px) saturate(1.3);box-shadow:inset 0 1px 0 var(--pptc-hi),0 16px 32px -20px color-mix(in srgb,#000 65%,transparent)}
.pptc-pill .pptc-count{min-width:18px;height:18px;border-radius:999px;background:var(--dsw-alias-brand-primary);color:#fff;font-size:11px;display:inline-flex;align-items:center;justify-content:center;padding:0 5px}
.pptc-toast{position:fixed;left:16px;bottom:18px;z-index:59;pointer-events:auto;max-width:340px;padding:10px 12px;border-radius:14px;font-size:12.5px;color:var(--dsw-alias-label-secondary);background:var(--pptc-glass);border:1px solid var(--pptc-edge);backdrop-filter:blur(16px) saturate(1.2);-webkit-backdrop-filter:blur(16px) saturate(1.2);box-shadow:inset 0 1px 0 var(--pptc-hi),var(--pptc-shadow);display:flex;align-items:center;gap:10px}
.pptc-toastText{flex:1;line-height:1.5}
.pptc-tab{position:relative}
.pptc-tab::after{content:"";position:absolute;left:12px;right:12px;bottom:1px;height:2px;border-radius:2px;background:transparent;transition:background .15s,box-shadow .15s}
.pptc-tab[data-on="true"]::after{background:var(--dsw-alias-brand-primary);box-shadow:0 0 10px color-mix(in srgb,var(--dsw-alias-brand-primary) 55%,transparent)}
.pptc-btn-success{background:linear-gradient(180deg,color-mix(in srgb,#fff 26%,transparent),transparent 62%),var(--dsw-alias-state-success-primary);border-color:var(--dsw-alias-state-success-primary);color:#fff;box-shadow:inset 0 1px 0 color-mix(in srgb,#fff 45%,transparent),0 10px 22px -12px var(--dsw-alias-state-success-primary)}
.pptc-btn-success:hover:not(:disabled){filter:brightness(1.05)}
.pptc-badge[data-kind="person"]{color:var(--dsw-alias-state-success-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 40%,transparent)}
.pptc-badge[data-kind="history"]{color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 40%,transparent)}
.pptc-badge[data-kind="taboo"]{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 38%,transparent)}
.pptc-badge[data-kind="deck"]{color:var(--dsw-alias-state-warn-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 38%,transparent)}
.pptc-badge[data-kind="auto"]{color:var(--dsw-alias-state-warn-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 32%,transparent)}
.pptc-tag[data-kind="user"]{color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 35%,transparent)}
.pptc-avatarImg{width:100%;height:100%;object-fit:cover;border-radius:inherit;display:block}
.pptc-avatarPicker{display:flex;flex-direction:column;align-items:center;gap:4px}
.pptc-avatarPicker > .pptc-btn{padding:2px 8px;font-size:12px}
.pptc-avatarPanel{margin-top:8px;padding:10px;border-radius:12px;border:1px solid var(--pptc-edge);background:var(--pptc-glass-strong);box-shadow:inset 0 1px 0 var(--pptc-hi),var(--pptc-shadow);width:100%}
.pptc-avatarChoices{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.pptc-avatarChoice{appearance:none;font-size:20px;height:42px;border-radius:12px;border:1px solid var(--pptc-edge);background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 55%,transparent);cursor:pointer;box-shadow:inset 0 1px 0 var(--pptc-hi);transition:transform .12s,border-color .15s,background .15s}
.pptc-avatarChoice:hover{transform:translateY(-1px)}
.pptc-avatarChoice[data-on="true"]{border-color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent)}
.pptc-steps{display:flex;flex-direction:column;gap:10px;margin-top:14px}
.pptc-step{display:flex;gap:12px;align-items:flex-start;padding:10px 12px;border-radius:12px;border:1px solid var(--pptc-edge);background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 45%,transparent)}
.pptc-stepNo{flex:0 0 auto;width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:12px;color:#fff;background:linear-gradient(160deg,var(--dsw-alias-brand-primary),color-mix(in srgb,var(--dsw-alias-brand-primary) 55%,#000));box-shadow:inset 0 1px 0 color-mix(in srgb,#fff 45%,transparent)}
.pptc-faq{padding:10px 0;border-top:1px solid var(--pptc-edge);margin-top:4px}
.pptc-faq:first-of-type{border-top:0;margin-top:0}
.pptc-featureList{margin:8px 0 0;padding-left:18px;font-size:12px;color:var(--dsw-alias-label-secondary);line-height:1.8}
.pptc-btnSm{padding:3px 10px;font-size:12px}
.pptc-avatarBtn{position:relative;appearance:none;border:0;background:transparent;padding:0;cursor:pointer;border-radius:18px}
.pptc-avatarBtn:hover .pptc-avatarBadge{opacity:1;transform:translateY(0)}
.pptc-avatarBadge{position:absolute;left:50%;bottom:-6px;transform:translate(-50%,4px);white-space:nowrap;font-size:10.5px;padding:1px 8px;border-radius:999px;background:var(--dsw-alias-brand-primary);color:#fff;opacity:0;transition:opacity .15s,transform .15s;pointer-events:none;box-shadow:0 4px 10px -6px var(--dsw-alias-brand-primary)}
.pptc-updateResult{margin-top:10px;padding:10px 12px;border-radius:12px;border:1px solid var(--pptc-edge);background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 55%,transparent);font-size:12.5px;display:flex;flex-direction:column;gap:4px}
.pptc-templatePreview{margin-top:8px;padding:8px 10px;border-radius:10px;border:1px solid var(--pptc-edge);background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 45%,transparent);display:flex;flex-direction:column;gap:6px}
.pptc-swatches{display:flex;gap:6px;flex-wrap:wrap}
.pptc-swatch{width:22px;height:22px;border-radius:6px;border:1px solid var(--pptc-edge);display:inline-block}
.pptc-deckRow{border:1px solid var(--pptc-edge);border-radius:12px;padding:8px 10px;margin-bottom:8px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 40%,transparent)}
.pptc-deckRow[data-open="true"]{border-color:var(--dsw-alias-brand-primary)}
.pptc-deckHead{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.pptc-deckTitle{flex:1 1 140px;min-width:0;font-weight:600;font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pptc-deckEditor{margin-top:10px;display:flex;flex-direction:column;gap:10px}
.pptc-starBox{margin-top:14px;padding:12px;border-radius:12px;border:1px dashed var(--pptc-edge);display:flex;flex-direction:column;gap:10px;align-items:flex-start;background:color-mix(in srgb,var(--dsw-alias-brand-primary) 6%,transparent)}
.pptc-importBox{margin-top:10px;padding:10px;border-radius:12px;border:1px dashed var(--pptc-edge);display:flex;flex-direction:column;gap:8px}
@media (max-width: 560px){
  .pptc-root{padding:14px 14px 40px}
  .pptc-head{flex-direction:column;align-items:flex-start;gap:8px;padding:12px 14px}
  .pptc-title{font-size:17px}
  .pptc-card{padding:13px;border-radius:14px}
  .pptc-kv{grid-template-columns:72px 1fr;gap:4px 10px}
  .pptc-fieldhead{flex-direction:column;align-items:flex-start;gap:2px}
  .pptc-savebar{flex-wrap:wrap;gap:8px}
  .pptc-statRow{gap:10px;font-size:11.5px}
  .pptc-sheetWrap{padding:0 8px 10px}
  .pptc-sheet{max-width:none;padding:10px 12px 12px}
  .pptc-sheetList{max-height:50vh}
  .pptc-sheetFoot{flex-wrap:wrap;gap:8px}
  .pptc-avatarPanel{padding:8px}
  .pptc-preview{font-size:11px}
  .pptc-option{padding:10px}
}
@media (min-width: 980px){
  .pptc-inner{max-width:860px}
}
@keyframes pptc-sheet-in{from{transform:translateY(24px)}to{transform:translateY(0)}}
@keyframes pptc-fade{from{background-color:transparent}to{background-color:color-mix(in srgb,#000 32%,transparent)}}
@media (prefers-reduced-motion: reduce){
  .pptc-card,.pptc-card.pptc-tilt:hover,.pptc-chip,.pptc-option,.pptc-item,.pptc-btn,.pptc-avatarChoice{transition:none;transform:none}
  .pptc-sheet,.pptc-backdrop{animation:none}
}
`
    function Styles() {
      return h('style', null, CSS)
    }

    class Boundary extends React.Component {
      constructor(props) {
        super(props)
        this.state = { error: null }
      }
      static getDerivedStateFromError(error) {
        return { error }
      }
      componentDidCatch(error) {
        try {
          console.error('[ppt-companion] render failed', error)
        } catch {}
      }
      render() {
        if (this.state.error) {
          return h(
            'div',
            { style: { padding: 24, color: 'var(--dsw-alias-state-error-primary)', whiteSpace: 'pre-wrap', fontSize: 12 } },
            `dsh-PPT-Assistant 渲染失败：${String(this.state.error?.message || this.state.error)}`,
          )
        }
        return this.props.children
      }
    }

    function Banner({ kind, children }) {
      return h('div', { className: 'pptc-banner', 'data-kind': kind || 'info' }, children)
    }

    function Option({ on, label, desc, onClick }) {
      return h(
        'button',
        { type: 'button', className: 'pptc-option', 'data-on': on ? 'true' : 'false', onClick },
        h('span', { className: 'pptc-dot', 'aria-hidden': 'true' }),
        h(
          'span',
          null,
          h('span', { className: 'pptc-optionLabel' }, label),
          desc ? h('span', { className: 'pptc-optionDesc', style: { display: 'block' } }, desc) : null,
        ),
      )
    }

    function Chips({ values, current, onToggle }) {
      return h(
        'div',
        { className: 'pptc-chips' },
        values.map(([value, label]) =>
          h(
            'button',
            {
              key: value,
              type: 'button',
              className: 'pptc-chip',
              'data-on': current.includes(value) ? 'true' : 'false',
              onClick: () => onToggle(value),
            },
            label,
          ),
        ),
      )
    }

    function Steps({ index, total }) {
      const marks = []
      for (let i = 0; i < total; i += 1) {
        marks.push(
          h('span', {
            key: i,
            className: 'pptc-dotmark',
            'data-state': i < index ? 'done' : i === index ? 'now' : 'todo',
          }),
        )
      }
      return h('span', { className: 'pptc-dots', 'aria-hidden': 'true' }, marks)
    }

    const STEPS = [
      'name',
      'gender',
      'persona',
      'userType',
      'scenes',
      'spec',
      'styles',
      'depth',
      'memory',
      'prompt',
    ]

    function validStep(draft, key) {
      switch (key) {
        case 'name':
          return draft.name.trim().length > 0 && draft.name.trim().length <= 24
        case 'gender':
          return Boolean(draft.gender)
        case 'persona':
          return Boolean(draft.personaType)
        case 'userType':
          return Boolean(draft.userType)
        case 'scenes':
          return draft.scenes.length > 0
        case 'spec': {
          const pages = draft.pages || {}
          const size = draft.pageSize || {}
          const pagesOk =
            pages.mode === 'exact'
              ? pages.count >= 1 && pages.count <= 60
              : pages.min >= 1 && pages.max >= pages.min && pages.max <= 60
          const sizeOk =
            size.preset !== 'custom' ||
            (size.widthCm >= 5 && size.widthCm <= 100 && size.heightCm >= 5 && size.heightCm <= 100)
          return pagesOk && sizeOk
        }
        case 'styles':
          return draft.styles.length > 0
        case 'depth':
          return Boolean(draft.depth)
        case 'memory':
          return Boolean(draft.memoryConfirm)
        default:
          return true
      }
    }

    function initialDraft(prefs) {
      const base = prefs || {}
      return {
        name: '',
        gender: '',
        personaType: 'lively',
        avatar: '',
        userType: base.userType || 'other',
        scenes: base.scenes || ['teaching', 'report', 'proposal', 'launch', 'academic'],
        pages: base.pages || { mode: 'range', min: 8, max: 12, count: 12 },
        pageSize: base.pageSize || { preset: '16:9', widthCm: 33.87, heightCm: 19.05 },
        styles: base.styles || ['business', 'academic', 'tech', 'minimal', 'playful'],
        defaultStyle: base.defaultStyle || 'business',
        depth: base.depth || 'pptx',
        memoryConfirm: base.memoryConfirm || 'confirm',
        promptTemplate: base.promptTemplate || '',
      }
    }

    function Wizard({ prefs, t, onDone }) {
      const [phase, setPhase] = useState('welcome')
      const [index, setIndex] = useState(0)
      const [draft, setDraft] = useState(() => initialDraft(prefs))
      const [error, setError] = useState('')
      const [busy, setBusy] = useState(false)
      const step = STEPS[index]
      const set = (patch) => setDraft((prev) => ({ ...prev, ...patch }))

      const toggle = (key, value) =>
        setDraft((prev) => {
          const list = prev[key]
          if (list.includes(value)) {
            if (list.length === 1) return prev
            const next = list.filter((item) => item !== value)
            const out = { ...prev, [key]: next }
            if (key === 'styles' && !next.includes(prev.defaultStyle)) out.defaultStyle = next[0]
            return out
          }
          return { ...prev, [key]: [...list, value] }
        })

      const title = t('wizardTitle', { n: index + 1, total: STEPS.length })

      async function submit() {
        setBusy(true)
        setError('')
        try {
          await api('/persona', {
            name: draft.name.trim(),
            gender: draft.gender,
            personaType: draft.personaType,
            avatar: draft.avatar ? { type: 'emoji', value: draft.avatar } : null,
            preferences: {
              userType: draft.userType,
              scenes: draft.scenes,
              pages: draft.pages,
              pageSize: draft.pageSize,
              styles: draft.styles,
              defaultStyle: draft.defaultStyle,
              depth: draft.depth,
              memoryConfirm: draft.memoryConfirm,
              promptTemplate: draft.promptTemplate,
            },
          })
          await onDone()
        } catch (err) {
          setError(err.message || t('error'))
        } finally {
          setBusy(false)
        }
      }

      if (phase === 'welcome') {
        return h(
          'div',
          { className: 'pptc-card pptc-tilt' },
          h('div', { className: 'pptc-title', style: { marginBottom: 10 } }, t('welcomeTitle')),
          h('p', { className: 'pptc-muted', style: { margin: '0 0 8px' } }, t('welcomeBody', { total: STEPS.length })),
          h(
            'ul',
            { className: 'pptc-muted', style: { margin: '0 0 16px', paddingLeft: 18 } },
            h('li', null, t('q.name')),
            h('li', null, t('q.gender')),
            h('li', null, t('q.persona')),
            h('li', null, t('q.userType')),
            h('li', null, t('q.scenes')),
            h('li', null, t('q.spec')),
            h('li', null, t('q.styles')),
            h('li', null, t('q.depth')),
            h('li', null, t('q.memory')),
            h('li', null, t('q.prompt')),
          ),
          h(
            'button',
            { type: 'button', className: 'pptc-btn pptc-btn-primary', onClick: () => setPhase('step') },
            t('start'),
          ),
        )
      }

      if (phase === 'review') {
        const rows = [
          [t('q.name'), draft.name],
          [t('q.gender'), GENDER_LABELS[draft.gender] || '—'],
          [t('q.persona'), PERSONA_LABELS[draft.personaType] || '—'],
          [t('q.userType'), USER_TYPE_LABELS[draft.userType] || '其他'],
          [t('avatar.label'), draft.avatar || '（用名字首字）'],
          [t('q.scenes'), draft.scenes.map((item) => SCENE_LABELS[item]).join('、')],
          [t('q.spec'), `${pagesText(draft.pages, t)} · ${sizeText(draft.pageSize)}`],
          [t('q.styles'), draft.styles.map((item) => STYLE_LABELS[item]).join('、')],
          [t('defaultStyle'), STYLE_LABELS[draft.defaultStyle] || '—'],
          [t('q.depth'), (DEPTH_OPTIONS.find((item) => item[0] === draft.depth) || [])[1] || '—'],
          [t('q.memory'), (MEMORY_OPTIONS.find((item) => item[0] === draft.memoryConfirm) || [])[1] || '—'],
          [t('q.prompt'), draft.promptTemplate.trim() || '—'],
          [t('personaCard.created'), formatDay(Date.now())],
        ]
        return h(
          'div',
          { className: 'pptc-card' },
          h('div', { className: 'pptc-title', style: { marginBottom: 10 } }, t('reviewTitle')),
          h(Banner, { kind: 'warn' }, t('reviewWarn')),
          h(
            'dl',
            { className: 'pptc-kv' },
            rows.flatMap(([label, value]) => [
              h('dt', { key: `${label}-k` }, label),
              h('dd', { key: `${label}-v` }, value),
            ]),
          ),
          error ? h('div', { style: { marginTop: 12 } }, h(Banner, { kind: 'error' }, error)) : null,
          h(
            'div',
            { className: 'pptc-wizardFoot' },
            h(
              'button',
              {
                type: 'button',
                className: 'pptc-btn pptc-btn-ghost',
                onClick: () => {
                  setPhase('step')
                  setIndex(STEPS.length - 1)
                },
              },
              t('back'),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'pptc-btn pptc-btn-primary',
                disabled: busy,
                onClick: submit,
              },
              busy ? '…' : t('lock'),
            ),
          ),
        )
      }

      let control = null
      if (step === 'name') {
        control = h(
          'div',
          null,
          h('input', {
            className: 'pptc-input',
            value: draft.name,
            maxLength: 24,
            placeholder: '小澜',
            autoFocus: true,
            onChange: (event) => set({ name: event.target.value }),
          }),
          h(
            'div',
            { className: 'pptc-field', style: { marginTop: 14 } },
            h('div', { className: 'pptc-fieldhead' }, h('span', { className: 'pptc-label' }, t('avatar.pick'))),
            h(
              'div',
              { className: 'pptc-avatarChoices', style: { gridTemplateColumns: 'repeat(8, minmax(0, 1fr))' } },
              AVATAR_PRESETS.map((emoji) =>
                h(
                  'button',
                  {
                    key: emoji,
                    type: 'button',
                    className: 'pptc-avatarChoice',
                    'data-on': draft.avatar === emoji ? 'true' : 'false',
                    onClick: () => set({ avatar: draft.avatar === emoji ? '' : emoji }),
                  },
                  emoji,
                ),
              ),
            ),
          ),
        )
      } else if (step === 'gender') {
        control = h(
          'div',
          null,
          ['female', 'male', 'neutral'].map((value) =>
            h(Option, {
              key: value,
              on: draft.gender === value,
              label: GENDER_LABELS[value],
              onClick: () => set({ gender: value }),
            }),
          ),
        )
      } else if (step === 'persona') {
        control = h(
          'div',
          null,
          Object.keys(PERSONA_LABELS).map((value) =>
            h(Option, {
              key: value,
              on: draft.personaType === value,
              label: PERSONA_LABELS[value],
              desc: PERSONA_HINTS[value],
              onClick: () => set({ personaType: value }),
            }),
          ),
          h(
            'div',
            { className: 'pptc-field', style: { marginTop: 14 } },
            h(
              'div',
              { className: 'pptc-fieldhead' },
              h('span', { className: 'pptc-label' }, t('personaCard.load')),
              h('span', { className: 'pptc-muted', style: { fontSize: 12 } }, t('personaCard.loadHint')),
            ),
            h(
              'pre',
              { className: 'pptc-preview', style: { maxHeight: 150 } },
              ['【PERSONA_LOAD】', ...PERSONA_LOAD_TOKENS, '【PERSONA_END】'].join('\n'),
            ),
          ),
        )
      } else if (step === 'userType') {
        control = h(
          'div',
          { className: 'pptc-chips' },
          Object.entries(USER_TYPE_LABELS).map(([key, label]) =>
            h(
              'button',
              {
                key,
                type: 'button',
                className: 'pptc-chip',
                'data-on': draft.userType === key ? 'true' : 'false',
                onClick: () => set({ userType: key }),
              },
              label,
            ),
          ),
        )
      } else if (step === 'scenes') {
        control = h(Chips, {
          values: Object.entries(SCENE_LABELS),
          current: draft.scenes,
          onToggle: (value) => toggle('scenes', value),
        })
      } else if (step === 'spec') {
        control = h(
          'div',
          null,
          h(PagesEditor, { value: draft.pages, onChange: (pages) => set({ pages }), t }),
          h('div', { style: { marginTop: 20 } }, h(SizeEditor, { value: draft.pageSize, onChange: (pageSize) => set({ pageSize }), t })),
        )
      } else if (step === 'styles') {
        control = h(
          'div',
          null,
          h(Chips, {
            values: Object.entries(STYLE_LABELS),
            current: draft.styles,
            onToggle: (value) => toggle('styles', value),
          }),
          h(
            'div',
            { className: 'pptc-row', style: { marginTop: 14 } },
            h('span', { className: 'pptc-label' }, t('defaultStyle')),
            h(
              'select',
              {
                className: 'pptc-input',
                style: { width: 180 },
                value: draft.defaultStyle,
                onChange: (event) => set({ defaultStyle: event.target.value }),
              },
              draft.styles.map((value) => h('option', { key: value, value }, STYLE_LABELS[value])),
            ),
          ),
        )
      } else if (step === 'depth') {
        control = h(
          'div',
          null,
          DEPTH_OPTIONS.map(([value, label, desc]) =>
            h(Option, {
              key: value,
              on: draft.depth === value,
              label,
              desc,
              onClick: () => set({ depth: value }),
            }),
          ),
        )
      } else if (step === 'memory') {
        control = h(
          'div',
          null,
          MEMORY_OPTIONS.map(([value, label, desc]) =>
            h(Option, {
              key: value,
              on: draft.memoryConfirm === value,
              label,
              desc,
              onClick: () => set({ memoryConfirm: value }),
            }),
          ),
        )
      } else {
        control = h('textarea', {
          className: 'pptc-textarea',
          value: draft.promptTemplate,
          maxLength: 6000,
          placeholder: '例如：每页不超过 5 行，正文 18pt 以上；结尾放一页“下一步行动”。',
          onChange: (event) => set({ promptTemplate: event.target.value }),
        })
      }

      const canNext = validStep(draft, step)
      return h(
        'div',
        { className: 'pptc-card' },
        h('div', { className: 'pptc-progress' }, h(Steps, { index, total: STEPS.length }), h('span', { className: 'pptc-muted' }, title)),
        h('div', { className: 'pptc-title', style: { marginBottom: 4 } }, t(`q.${step}`)),
        h('div', { className: 'pptc-muted', style: { marginBottom: 14, fontSize: 12 } }, t(`q.${step}Hint`)),
        control,
        error ? h('div', { style: { marginTop: 12 } }, h(Banner, { kind: 'error' }, error)) : null,
        h(
          'div',
          { className: 'pptc-wizardFoot' },
          index > 0
            ? h(
                'button',
                { type: 'button', className: 'pptc-btn pptc-btn-ghost', onClick: () => setIndex(index - 1) },
                t('prev'),
              )
            : h('span'),
          h(
            'button',
            {
              type: 'button',
              className: 'pptc-btn pptc-btn-primary',
              disabled: !canNext,
              onClick: () => {
                if (index === STEPS.length - 1) setPhase('review')
                else setIndex(index + 1)
              },
            },
            index === STEPS.length - 1 ? t('toReview') : t('next'),
          ),
        ),
      )
    }

    function AvatarView({ avatar, name, size }) {
      const dim = size || 52
      const base = {
        width: dim,
        height: dim,
        borderRadius: Math.round(dim * 0.3),
        fontSize: Math.round(dim * 0.44),
      }
      if (avatar && avatar.type === 'image') {
        const file = String(avatar.value).split(/[\\/]/).pop()
        return h(
          'span',
          { className: 'pptc-avatar', style: base },
          h('img', {
            className: 'pptc-avatarImg',
            src: `/api/ppt-companion/uploads/${encodeURIComponent(file)}`,
            alt: '',
          }),
        )
      }
      if (avatar && avatar.type === 'emoji') {
        return h('span', { className: 'pptc-avatar', style: base }, avatar.value)
      }
      return h('span', { className: 'pptc-avatar', style: base }, (name || '?').slice(0, 1))
    }

    function AvatarPanel({ persona, t, notify, onPick, onClose }) {
      const [busy, setBusy] = useState(false)
      const fileInput = useRef(null)

      const choose = async (avatar) => {
        setBusy(true)
        try {
          await onPick(avatar)
          onClose()
        } catch (err) {
          notify(err.message)
        } finally {
          setBusy(false)
        }
      }

      const upload = async (file) => {
        if (!file) return
        setBusy(true)
        try {
          const data = await new Promise((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = () => resolve(String(reader.result || ''))
            reader.onerror = () => reject(new Error('读取图片失败'))
            reader.readAsDataURL(file)
          })
          const saved = await api('/uploads', { name: file.name, data })
          await choose({ type: 'image', value: saved.path })
        } catch (err) {
          notify(err.message)
        } finally {
          setBusy(false)
          if (fileInput.current) fileInput.current.value = ''
        }
      }

      return h(
        'div',
        { className: 'pptc-avatarPanel' },
        h(
          'div',
          { className: 'pptc-fieldhead' },
          h('span', { className: 'pptc-label' }, t('avatar.preset')),
          h(
            'button',
            { type: 'button', className: 'pptc-btn pptc-btn-ghost', onClick: onClose },
            '✕',
          ),
        ),
        h(
          'div',
          { className: 'pptc-avatarChoices' },
          AVATAR_PRESETS.map((emoji) =>
            h(
              'button',
              {
                key: emoji,
                type: 'button',
                className: 'pptc-avatarChoice',
                'data-on':
                  persona.avatar && persona.avatar.type === 'emoji' && persona.avatar.value === emoji
                    ? 'true'
                    : 'false',
                onClick: () => choose({ type: 'emoji', value: emoji }),
              },
              emoji,
            ),
          ),
        ),
        h(
          'div',
          { className: 'pptc-row', style: { marginTop: 10, gap: 8, flexWrap: 'wrap' } },
          h('input', {
            ref: fileInput,
            type: 'file',
            accept: 'image/png,image/jpeg,image/webp',
            style: { display: 'none' },
            onChange: (event) => upload(event.target.files && event.target.files[0]),
          }),
          h(
            'button',
            {
              type: 'button',
              className: 'pptc-btn',
              disabled: busy,
              onClick: () => fileInput.current && fileInput.current.click(),
            },
            busy ? t('avatar.uploading') : t('avatar.upload'),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'pptc-btn pptc-btn-ghost',
              disabled: busy,
              onClick: () => choose(null),
            },
            t('avatar.reset'),
          ),
        ),
      )
    }

    function PersonaTab({ state, t, reload, notify }) {
      const persona = state.persona
      const created = formatDay(persona.createdAt)
      const userType = state.preferences.userType || 'other'
      const [avatarOpen, setAvatarOpen] = useState(false)

      const pickAvatar = async (avatar) => {
        await api('/persona/avatar', { avatar })
        notify(t('avatar.changed'), 'ok')
        await reload()
      }
      const setUserType = async (value) => {
        try {
          await api('/preferences', { patch: { userType: value } })
          await reload()
        } catch (err) {
          notify(err.message)
        }
      }

      return h(
        'div',
        null,
        h(
          'div',
          { className: 'pptc-card pptc-tilt' },
          h(
            'div',
            { className: 'pptc-row', style: { alignItems: 'flex-start', gap: 14 } },
            h(
              'button',
              {
                type: 'button',
                className: 'pptc-avatarBtn',
                title: t('avatar.change'),
                onClick: () => setAvatarOpen((value) => !value),
              },
              h(AvatarView, { avatar: persona.avatar, name: persona.name, size: 64 }),
              h('span', { className: 'pptc-avatarBadge' }, t('avatar.change')),
            ),
            h(
              'div',
              { style: { flex: 1, minWidth: 0 } },
              h('div', { className: 'pptc-title' }, persona.name),
              h(
                'div',
                { style: { marginTop: 6, display: 'flex', gap: 6, flexWrap: 'wrap' } },
                h('span', { className: 'pptc-tag' }, GENDER_LABELS[persona.gender] || '—'),
                h('span', { className: 'pptc-tag' }, PERSONA_LABELS[persona.personaType] || '—'),
                h('span', { className: 'pptc-tag', 'data-kind': 'user' }, USER_TYPE_LABELS[userType] || '其他'),
                h('span', { className: 'pptc-tag', 'data-locked': 'true' }, `🔒 ${t('personaCard.locked')}`),
              ),
              h(
                'div',
                { className: 'pptc-statRow' },
                h('span', { className: 'pptc-stat' }, `📝 ${t('personaCard.memoriesValue', { n: state.memories.length })}`),
                h('span', { className: 'pptc-stat' }, `⏳ ${t('settings.pending')} ${state.proposals.length}`),
              ),
            ),
            h(
              'button',
              {
                type: 'button',
                className: 'pptc-btn pptc-btn-primary pptc-btnSm',
                onClick: () => setAvatarOpen((value) => !value),
              },
              t('avatar.change'),
            ),
          ),
          avatarOpen
            ? h(AvatarPanel, {
                persona,
                t,
                notify,
                onPick: pickAvatar,
                onClose: () => setAvatarOpen(false),
              })
            : null,
          h(
            'dl',
            { className: 'pptc-kv' },
            h('dt', null, t('personaCard.created')),
            h('dd', null, created),
            h('dt', null, t('personaCard.fingerprint')),
            h('dd', null, h('span', { className: 'pptc-mono' }, String(persona.hash || '').slice(0, 16))),
          ),
          h(
            'div',
            { className: 'pptc-field', style: { marginTop: 14 } },
            h(
              'div',
              { className: 'pptc-fieldhead' },
              h('span', { className: 'pptc-label' }, t('userType.label')),
              h('span', { className: 'pptc-muted', style: { fontSize: 12 } }, t('userType.hint')),
            ),
            h(
              'div',
              { className: 'pptc-chips' },
              Object.entries(USER_TYPE_LABELS).map(([key, label]) =>
                h(
                  'button',
                  {
                    key,
                    type: 'button',
                    className: 'pptc-chip',
                    'data-on': userType === key ? 'true' : 'false',
                    onClick: () => setUserType(key),
                  },
                  label,
                ),
              ),
            ),
          ),
          h(
            'div',
            { className: 'pptc-field', style: { marginTop: 14 } },
            h(
              'div',
              { className: 'pptc-fieldhead' },
              h('span', { className: 'pptc-label' }, t('personaCard.load')),
              h('span', { className: 'pptc-muted', style: { fontSize: 12 } }, t('personaCard.loadHint')),
            ),
            h(
              'pre',
              { className: 'pptc-preview', style: { maxHeight: 180 } },
              ['【PERSONA_LOAD】', ...(persona.load || []), '【PERSONA_END】'].join('\n'),
            ),
          ),
          h('div', { style: { marginTop: 14 } }, h(Banner, null, t('personaNote'))),
        ),
      )
    }

    function GuideTab({ state, t }) {
      const steps = [
        ['1', t('guide.s1t'), t('guide.s1b')],
        ['2', t('guide.s2t'), t('guide.s2b')],
        ['3', t('guide.s3t'), t('guide.s3b')],
        ['4', t('guide.s4t'), t('guide.s4b')],
        ['5', t('guide.s5t'), t('guide.s5b')],
      ]
      const faqs = [
        ['q1', 'a1'],
        ['q2', 'a2'],
        ['q3', 'a3'],
        ['q4', 'a4'],
      ]
      return h(
        'div',
        null,
        h(
          'div',
          { className: 'pptc-card' },
          h('div', { className: 'pptc-title' }, t('guide.title')),
          h('div', { className: 'pptc-muted', style: { marginTop: 4 } }, t('guide.intro')),
          h(
            'div',
            { className: 'pptc-steps' },
            steps.map(([no, title, body], index) =>
              h(
                'div',
                { className: 'pptc-step', key: index },
                h('span', { className: 'pptc-stepNo' }, no),
                h(
                  'div',
                  { style: { minWidth: 0 } },
                  h('div', { style: { fontWeight: 600 } }, title),
                  h('div', { className: 'pptc-muted', style: { fontSize: 12, marginTop: 2 } }, body),
                ),
              ),
            ),
          ),
        ),
        h(
          'div',
          { className: 'pptc-card' },
          h('div', { className: 'pptc-cardhead' }, h('span', { className: 'pptc-cardtitle' }, t('guide.faq'))),
          faqs.map(([q, a]) =>
            h(
              'div',
              { className: 'pptc-faq', key: q },
              h('div', { style: { fontWeight: 600 } }, t(`guide.${q}`)),
              h('div', { className: 'pptc-muted', style: { fontSize: 12, marginTop: 2 } }, t(`guide.${a}`)),
            ),
          ),
        ),
      )
    }

    const PAGE_LABELS = { '16:9': '16:9 宽屏', '4:3': '4:3 传统投影', A4: 'A4 竖版讲义', custom: '自定义' }
    const PAGE_DEFAULT = {
      '16:9': { widthCm: 33.87, heightCm: 19.05 },
      '4:3': { widthCm: 25.4, heightCm: 19.05 },
      A4: { widthCm: 21, heightCm: 29.7 },
    }
    const MEMORY_KIND_LABELS = {
      style: '风格偏好',
      deck: '整份 PPT',
      slide: '具体一页',
      taboo: '禁忌/必带',
      person: '个人信息',
      history: '共同经历',
      note: '其他',
    }
    const FONT_LABELS = { modern: '现代 · 微软雅黑', literary: '文学 · 宋体标题 + 楷体引文' }
    const USER_TYPE_LABELS = { teacher: '老师', student: '学生', office: '职场人', manager: '管理者', creator: '创作者', other: '其他' }
    const AVATAR_PRESETS = ['🌸', '📚', '✏️', '🎨', '🌙', '🐳', '🍊', '✨']
    const REPO_URL = 'https://github.com/LRJ-Lanjin/dsh-PPT-Assistant'
    const KIND_LABELS = {
      content: '要点页',
      section: '章节页',
      quote: '金句页',
      stats: '数据页',
      practice: '练习页',
      card: '知识卡',
      timeline: '时间轴',
      process: '流程页',
      compare: '对比表',
      table: '表格页',
      chart: '图表页',
      closing: '结束页',
    }
    const PERSONA_LOAD_TOKENS = [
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

    function pagesText(pages, t) {
      if (!pages) return '—'
      if (pages.mode === 'exact') return t('pages.exactValue', { n: pages.count })
      return t('pages.rangeValue', { min: pages.min, max: pages.max })
    }

    function sizeText(size) {
      if (!size) return '—'
      const label = PAGE_LABELS[size.preset] || '自定义'
      if (size.preset === 'custom') return `${label} · ${size.widthCm}×${size.heightCm} cm`
      return `${label}（${size.widthCm}×${size.heightCm} cm）`
    }

    function NumberBox({ label, value, min, max, onChange, suffix }) {
      const [draft, setDraft] = useState(value === undefined || value === null ? '' : String(value))
      useEffect(() => {
        setDraft(value === undefined || value === null ? '' : String(value))
      }, [value])
      const commit = () => {
        const parsed = Number(draft)
        const low = min === undefined ? 0 : min
        const high = max === undefined ? 9999 : max
        const next = Number.isFinite(parsed) ? Math.min(high, Math.max(low, Math.round(parsed))) : low
        setDraft(String(next))
        if (next !== value) onChange(next)
      }
      return h(
        'label',
        { className: 'pptc-numbox' },
        h('span', { className: 'pptc-fieldlabel' }, label),
        h(
          'span',
          { className: 'pptc-numboxRow' },
          h('input', {
            className: 'pptc-input pptc-inputSm',
            type: 'number',
            min,
            max,
            value: draft,
            onChange: (event) => setDraft(event.target.value),
            onBlur: commit,
            onKeyDown: (event) => {
              if (event.key === 'Enter') event.currentTarget.blur()
            },
          }),
          suffix ? h('span', { className: 'pptc-muted' }, suffix) : null,
        ),
      )
    }

    function PagesEditor({ value, onChange, t }) {
      const pages = value || { mode: 'range', min: 8, max: 12, count: 12 }
      const patch = (next) => onChange({ ...pages, ...next })
      return h(
        'div',
        null,
        h(
          'div',
          { className: 'pptc-fieldhead' },
          h('span', { className: 'pptc-label' }, t('prefs.pages')),
          h('span', { className: 'pptc-muted', style: { fontSize: 12 } }, t('prefs.pagesHint')),
        ),
        h(
          'div',
          { className: 'pptc-chips', style: { marginBottom: 12 } },
          [
            ['range', t('pages.range')],
            ['exact', t('pages.exact')],
          ].map(([key, label]) =>
            h(
              'button',
              {
                key,
                type: 'button',
                className: 'pptc-chip',
                'data-on': pages.mode === key ? 'true' : 'false',
                onClick: () => patch({ mode: key }),
              },
              label,
            ),
          ),
        ),
        pages.mode === 'range'
          ? h(
              'div',
              { className: 'pptc-row', style: { gap: 16, flexWrap: 'wrap' } },
              h(NumberBox, { label: t('pages.min'), value: pages.min, min: 1, max: 60, onChange: (v) => patch({ min: Number(v) || 1 }) }),
              h(NumberBox, { label: t('pages.max'), value: pages.max, min: 1, max: 60, onChange: (v) => patch({ max: Number(v) || 1 }) }),
            )
          : h(NumberBox, {
              label: t('pages.count'),
              value: pages.count,
              min: 1,
              max: 60,
              onChange: (v) => patch({ count: Number(v) || 1 }),
            }),
      )
    }

    function SizeEditor({ value, onChange, t }) {
      const size = value || { preset: '16:9', widthCm: 33.87, heightCm: 19.05 }
      const choose = (preset) => {
        if (preset === 'custom') {
          onChange({ preset, widthCm: size.widthCm || 33.87, heightCm: size.heightCm || 19.05 })
          return
        }
        onChange({ preset, ...PAGE_DEFAULT[preset] })
      }
      return h(
        'div',
        null,
        h(
          'div',
          { className: 'pptc-fieldhead' },
          h('span', { className: 'pptc-label' }, t('prefs.size')),
          h('span', { className: 'pptc-muted', style: { fontSize: 12 } }, t('prefs.sizeHint')),
        ),
        h(
          'div',
          { className: 'pptc-chips' },
          Object.keys(PAGE_LABELS).map((key) =>
            h(
              'button',
              {
                key,
                type: 'button',
                className: 'pptc-chip',
                'data-on': size.preset === key ? 'true' : 'false',
                onClick: () => choose(key),
              },
              PAGE_LABELS[key],
            ),
          ),
        ),
        size.preset === 'custom'
          ? h(
              'div',
              { className: 'pptc-row', style: { gap: 16, marginTop: 12, flexWrap: 'wrap' } },
              h(NumberBox, {
                label: t('prefs.width'),
                value: size.widthCm,
                min: 5,
                max: 100,
                suffix: 'cm',
                onChange: (v) => onChange({ ...size, widthCm: Number(v) || 5 }),
              }),
              h(NumberBox, {
                label: t('prefs.height'),
                value: size.heightCm,
                min: 5,
                max: 100,
                suffix: 'cm',
                onChange: (v) => onChange({ ...size, heightCm: Number(v) || 5 }),
              }),
            )
          : null,
      )
    }

    function MemoryTab({ state, t, reload, notify }) {
      const [form, setForm] = useState({ kind: 'style', text: '', page: '', refType: 'file', refValue: '', refLabel: '' })
      const [filter, setFilter] = useState('all')
      const [confirmDelete, setConfirmDelete] = useState('')
      const [busy, setBusy] = useState(false)
      const [uploading, setUploading] = useState(false)
      const fileInput = useRef(null)
      const memories = [...state.memories]
        .sort((a, b) => b.createdAt - a.createdAt)
        .filter((memory) => filter === 'all' || memory.kind === filter)
      const proposals = state.proposals
      const set = (patch) => setForm((prev) => ({ ...prev, ...patch }))

      async function act(fn) {
        setBusy(true)
        try {
          await fn()
          await reload()
        } catch (err) {
          notify(err.message)
        } finally {
          setBusy(false)
        }
      }

      async function upload(file) {
        if (!file) return
        setUploading(true)
        try {
          const data = await new Promise((resolve, reject) => {
            const reader = new FileReader()
            reader.onload = () => resolve(String(reader.result || ''))
            reader.onerror = () => reject(new Error('读取文件失败'))
            reader.readAsDataURL(file)
          })
          const saved = await api('/uploads', { name: file.name, data })
          set({ refType: 'file', refValue: saved.path, refLabel: saved.name })
          notify(t('memory.uploaded'), 'ok')
        } catch (err) {
          notify(err.message)
        } finally {
          setUploading(false)
          if (fileInput.current) fileInput.current.value = ''
        }
      }

      async function submit() {
        const payload = { kind: form.kind, text: form.text }
        if (form.kind === 'slide') payload.page = Number(form.page) || undefined
        const refValue = String(form.refValue || '').trim()
        if (refValue) {
          payload.ref = {
            type: form.refType === 'url' ? 'url' : 'file',
            value: refValue,
            label: String(form.refLabel || '').trim(),
          }
        }
        await api('/memories', payload)
        setForm({ kind: form.kind, text: '', page: '', refType: form.refType, refValue: '', refLabel: '' })
      }

      const refLink = (ref) => {
        if (!ref) return null
        if (ref.type === 'url') return h('a', { href: ref.value, target: '_blank', rel: 'noreferrer', className: 'pptc-link' }, ref.label || ref.value)
        const base = String(ref.value).split(/[\\/]/).pop()
        const isImage = /\.(png|jpe?g|webp|gif)$/i.test(base)
        return h(
          'a',
          { href: `/api/ppt-companion/uploads/${encodeURIComponent(base)}`, target: '_blank', rel: 'noreferrer', className: 'pptc-link' },
          ref.label || base,
          isImage ? '（图片）' : '',
        )
      }

      const memoryMeta = (memory) =>
        [
          h('span', { key: 'k', className: 'pptc-badge', 'data-kind': memory.kind }, MEMORY_KIND_LABELS[memory.kind] || '其他'),
          memory.page ? h('span', { key: 'p' }, t('memory.pageTag', { n: memory.page })) : null,
          h('span', { key: 'd' }, formatDay(memory.createdAt)),
          h(
            'span',
            { key: 's' },
            memory.source === 'manual'
              ? t('memory.fromManual')
              : memory.source === 'auto'
                ? t('memory.fromAuto')
                : t('memory.fromChat'),
          ),
          memory.source === 'auto' ? h('span', { key: 'a', className: 'pptc-badge', 'data-kind': 'auto' }, t('memory.autoBadge')) : null,
        ].filter(Boolean)

      return h(
        'div',
        null,
        proposals.length
          ? h(
              'div',
              { className: 'pptc-card' },
              h('div', { className: 'pptc-cardhead' }, h('span', { className: 'pptc-cardtitle' }, t('memory.pending'))),
              h(
                'div',
                { className: 'pptc-list' },
                proposals.map((proposal) =>
                  h(
                    'div',
                    { className: 'pptc-item', 'data-stack': 'true', key: proposal.id },
                    h(
                      'div',
                      { className: 'pptc-itemBody' },
                      h('div', { className: 'pptc-itemText' }, proposal.content),
                      h(
                        'div',
                        { className: 'pptc-itemMeta' },
                        proposal.kind === 'preference'
                          ? h('span', { className: 'pptc-badge' }, t(`field.${proposal.field}`))
                          : h(
                              'span',
                              { className: 'pptc-badge', 'data-kind': proposal.memoryKind },
                              MEMORY_KIND_LABELS[proposal.memoryKind] || '其他',
                            ),
                        proposal.page ? h('span', null, t('memory.pageTag', { n: proposal.page })) : null,
                        proposal.ref ? h('span', null, refLink(proposal.ref)) : null,
                        h('span', null, formatDay(proposal.createdAt)),
                      ),
                    ),
                    h(
                      'div',
                      { className: 'pptc-itemActions' },
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'pptc-btn pptc-btn-success',
                          disabled: busy,
                          onClick: () => act(() => api(`/proposals/${proposal.id}/confirm`, {})),
                        },
                        t('memory.confirm'),
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'pptc-btn pptc-btn-ghost',
                          disabled: busy,
                          onClick: () => act(() => api(`/proposals/${proposal.id}/dismiss`, {})),
                        },
                        t('memory.dismiss'),
                      ),
                    ),
                  ),
                ),
              ),
            )
          : null,
        h(
          'div',
          { className: 'pptc-card' },
          h('div', { className: 'pptc-cardhead' }, h('span', { className: 'pptc-cardtitle' }, t('memory.addTitle'))),
          h(
            'div',
            { className: 'pptc-chips', style: { marginBottom: 10 } },
            Object.keys(MEMORY_KIND_LABELS).map((key) =>
              h(
                'button',
                {
                  key,
                  type: 'button',
                  className: 'pptc-chip',
                  'data-on': form.kind === key ? 'true' : 'false',
                  onClick: () => set({ kind: key }),
                },
                MEMORY_KIND_LABELS[key],
              ),
            ),
          ),
          form.kind === 'slide'
            ? h(
                'div',
                { className: 'pptc-pageNoRow' },
                h(NumberBox, {
                  label: t('memory.pageNo'),
                  value: form.page,
                  min: 1,
                  max: 200,
                  onChange: (value) => set({ page: value }),
                }),
                Number(form.page) > 0 ? null : h('span', { className: 'pptc-hint' }, t('memory.pageNeeded')),
              )
            : null,
          h('textarea', {
            className: 'pptc-textarea',
            value: form.text,
            placeholder: form.kind === 'deck' ? t('memory.deckPlaceholder') : t('memory.addPlaceholder'),
            onChange: (event) => set({ text: event.target.value }),
          }),
          h(
            'div',
            { className: 'pptc-refRow' },
            h('span', { className: 'pptc-fieldlabel' }, t('memory.ref')),
            h(
              'div',
              { className: 'pptc-chips' },
              [
                ['file', t('memory.refFile')],
                ['url', t('memory.refUrl')],
                ['none', t('memory.refNone')],
              ].map(([key, label]) =>
                h(
                  'button',
                  {
                    key,
                    type: 'button',
                    className: 'pptc-chip',
                    'data-on': form.refType === key ? 'true' : 'false',
                    onClick: () => set({ refType: key, refValue: key === 'none' ? '' : form.refValue }),
                  },
                  label,
                ),
              ),
            ),
          ),
          form.refType === 'file'
            ? h(
                'div',
                { className: 'pptc-row', style: { marginTop: 8, flexWrap: 'wrap' } },
                h('input', {
                  ref: fileInput,
                  type: 'file',
                  accept: '.pptx,image/png,image/jpeg,image/webp',
                  style: { display: 'none' },
                  onChange: (event) => upload(event.target.files && event.target.files[0]),
                }),
                h(
                  'button',
                  { type: 'button', className: 'pptc-btn', disabled: uploading, onClick: () => fileInput.current && fileInput.current.click() },
                  uploading ? t('memory.uploading') : t('memory.upload'),
                ),
                form.refValue
                  ? h('span', { className: 'pptc-mono', style: { fontSize: 11 } }, String(form.refValue).split(/[\\/]/).pop())
                  : h('span', { className: 'pptc-muted', style: { fontSize: 12 } }, t('memory.uploadHint')),
              )
            : null,
          form.refType === 'url'
            ? h('input', {
                className: 'pptc-input',
                style: { marginTop: 8 },
                value: form.refValue,
                placeholder: 'https://…',
                onChange: (event) => set({ refValue: event.target.value }),
              })
            : null,
          h(
            'div',
            { style: { marginTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
            h('span', { className: 'pptc-muted', style: { fontSize: 12 } }, t('memory.count', { n: state.memories.length })),
            h(
              'button',
              {
                type: 'button',
                className: 'pptc-btn pptc-btn-primary',
                disabled: busy || !form.text.trim() || (form.kind === 'slide' && !(Number(form.page) > 0)),
                onClick: () =>
                  act(async () => {
                    await submit()
                    notify(t('saved'), 'ok')
                  }),
              },
              t('memory.save'),
            ),
          ),
        ),
        h(
          'div',
          { className: 'pptc-card' },
          h(
            'div',
            { className: 'pptc-cardhead' },
            h('span', { className: 'pptc-cardtitle' }, t('memory.listTitle')),
            h(
              'select',
              {
                className: 'pptc-input',
                style: { width: 150 },
                'aria-label': t('memory.listTitle'),
                value: filter,
                onChange: (event) => setFilter(event.target.value),
              },
              h('option', { value: 'all' }, t('memory.filterAll')),
              Object.keys(MEMORY_KIND_LABELS).map((key) => h('option', { key, value: key }, MEMORY_KIND_LABELS[key])),
            ),
          ),
          memories.length
            ? h(
                'div',
                { className: 'pptc-list' },
                memories.map((memory) =>
                  h(
                    'div',
                    { className: 'pptc-item', key: memory.id },
                    h(
                      'div',
                      { className: 'pptc-itemBody' },
                      h('div', { className: 'pptc-itemText' }, memory.text),
                      memory.ref ? h('div', { style: { marginTop: 4 } }, refLink(memory.ref)) : null,
                      h('div', { className: 'pptc-itemMeta' }, memoryMeta(memory)),
                    ),
                    confirmDelete === memory.id
                      ? h(
                          'div',
                          { className: 'pptc-row', style: { gap: 6 } },
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'pptc-btn pptc-btn-danger',
                              disabled: busy,
                              onClick: () =>
                                act(async () => {
                                  await api(`/memories/${memory.id}/delete`, {})
                                  setConfirmDelete('')
                                }),
                            },
                            t('memory.deleteConfirm'),
                          ),
                          h(
                            'button',
                            {
                              type: 'button',
                              className: 'pptc-btn pptc-btn-ghost',
                              disabled: busy,
                              onClick: () => setConfirmDelete(''),
                            },
                            t('memory.deleteCancel'),
                          ),
                        )
                      : h(
                          'button',
                          {
                            type: 'button',
                            className: 'pptc-btn pptc-btn-ghost pptc-btn-danger',
                            disabled: busy,
                            onClick: () => setConfirmDelete(memory.id),
                          },
                          t('memory.delete'),
                        ),
                  ),
                ),
              )
            : h('div', { className: 'pptc-empty' }, t('memory.empty')),
        ),
      )
    }

    function TemplateCard({ draft, patch, t, notify }) {
      const [items, setItems] = useState([])
      const [analysis, setAnalysis] = useState(null)
      const [busy, setBusy] = useState(false)

      useEffect(() => {
        api('/templates')
          .then((data) => setItems((data && data.items) || []))
          .catch(() => setItems([]))
      }, [])

      useEffect(() => {
        let alive = true
        if (!draft.templateFile) {
          setAnalysis(null)
          return () => {
            alive = false
          }
        }
        setBusy(true)
        api('/templates/analyze', { name: draft.templateFile })
          .then((data) => {
            if (alive) setAnalysis(data)
          })
          .catch((err) => {
            if (alive) {
              setAnalysis(null)
              notify(err.message)
            }
          })
          .finally(() => {
            if (alive) setBusy(false)
          })
        return () => {
          alive = false
        }
      }, [draft.templateFile])

      const swatches =
        analysis && analysis.kind === 'pptx'
          ? ['lt1', 'dk1', 'accent1', 'accent2', 'accent3']
              .map((key) => analysis.colors && analysis.colors[key])
              .filter(Boolean)
          : (analysis && analysis.palette) || []

      return h(
        'div',
        { className: 'pptc-field' },
        h(
          'div',
          { className: 'pptc-fieldhead' },
          h('span', { className: 'pptc-label' }, t('prefs.template')),
          h('span', { className: 'pptc-muted', style: { fontSize: 12 } }, t('prefs.templateHint')),
        ),
        h(
          'div',
          { className: 'pptc-row', style: { gap: 8, flexWrap: 'wrap' } },
          h(
            'select',
            {
              className: 'pptc-input',
              style: { flex: '1 1 220px' },
              value: draft.templateFile || '',
              onChange: (event) =>
                patch({
                  ...draft,
                  templateFile: event.target.value,
                  useTemplate: Boolean(event.target.value),
                }),
            },
            h('option', { value: '' }, t('prefs.templateNone')),
            items.map((item) => h('option', { key: item.name, value: item.name }, item.label)),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'pptc-btn',
              onClick: () => {
                setBusy(true)
                api('/templates')
                  .then((data) => setItems((data && data.items) || []))
                  .catch((err) => notify(err.message))
                  .finally(() => setBusy(false))
              },
            },
            busy ? '…' : t('prefs.templateRefresh'),
          ),
        ),
        items.length === 0
          ? h('div', { className: 'pptc-muted', style: { fontSize: 12, marginTop: 6 } }, t('prefs.templateEmpty'))
          : null,
        analysis
          ? h(
              'div',
              { className: 'pptc-templatePreview' },
              swatches.length
                ? h(
                    'div',
                    { className: 'pptc-swatches' },
                    swatches.map((color) =>
                      h('span', {
                        key: color,
                        className: 'pptc-swatch',
                        style: { background: color.startsWith('#') ? color : `#${color}` },
                        title: color,
                      }),
                    ),
                  )
                : null,
              h(
                'div',
                { className: 'pptc-muted', style: { fontSize: 12 } },
                [
                  analysis.kind === 'pptx' ? t('prefs.templatePptx') : t('prefs.templateImage'),
                  analysis.size && analysis.size.widthCm
                    ? t('prefs.templateSize', { w: analysis.size.widthCm, h: analysis.size.heightCm })
                    : '',
                  analysis.fonts ? t('prefs.templateFonts', { title: analysis.fonts.title || '—', body: analysis.fonts.body || '—' }) : '',
                  analysis.layout && analysis.layout.title ? t('prefs.templateLayout') : '',
                ]
                  .filter(Boolean)
                  .join(' · '),
              ),
            )
          : null,
        h(
          'div',
          { className: 'pptc-row', style: { marginTop: 8 } },
          h(
            'button',
            {
              type: 'button',
              className: 'pptc-chip',
              'data-on': draft.useTemplate !== false ? 'true' : 'false',
              onClick: () => patch({ ...draft, useTemplate: draft.useTemplate === false }),
            },
            t('prefs.templateUse'),
          ),
        ),
      )
    }

    function PreferencesTab({ state, t, reload, notify }) {
      const [draft, setDraft] = useState(state.preferences)
      const [dirty, setDirty] = useState(false)
      const [busy, setBusy] = useState(false)
      const [savedAt, setSavedAt] = useState(0)
      useEffect(() => {
        setDraft(state.preferences)
        setDirty(false)
      }, [state.preferences])

      const patch = (next) => {
        setDraft(next)
        setDirty(true)
      }
      const toggle = (key, value) => {
        const list = draft[key]
        if (list.includes(value)) {
          if (list.length === 1) return
          const next = list.filter((item) => item !== value)
          const out = { ...draft, [key]: next }
          if (key === 'styles' && !next.includes(draft.defaultStyle)) out.defaultStyle = next[0]
          patch(out)
          return
        }
        patch({ ...draft, [key]: [...list, value] })
      }

      async function save() {
        setBusy(true)
        try {
          const data = await api('/preferences', { patch: draft })
          notify(t('prefs.saved'), 'ok')
          setSavedAt(Date.now())
          await reload()
          if (data) setDraft(data.preferences)
          setDirty(false)
        } catch (err) {
          notify(err.message)
        } finally {
          setBusy(false)
        }
      }

      return h(
        'div',
        null,
        h(
          'div',
          { className: 'pptc-savebar' },
          h(
            'span',
            { className: 'pptc-muted', style: { fontSize: 12 } },
            dirty ? t('prefs.dirty') : savedAt ? t('prefs.saved') : t('prefs.hint'),
          ),
          h(
            'button',
            { type: 'button', className: 'pptc-btn pptc-btn-primary', disabled: busy || !dirty, onClick: save },
            busy ? '…' : t('prefs.save'),
          ),
        ),
        h(
          'div',
          { className: 'pptc-card' },
          h(
            'div',
            { className: 'pptc-field' },
            h('div', { className: 'pptc-fieldhead' }, h('span', { className: 'pptc-label' }, t('prefs.scenes'))),
            h(Chips, {
              values: Object.entries(SCENE_LABELS),
              current: draft.scenes,
              onToggle: (value) => toggle('scenes', value),
            }),
          ),
          h(
            'div',
            { className: 'pptc-field' },
            h(PagesEditor, { value: draft.pages, onChange: (pages) => patch({ ...draft, pages }), t }),
          ),
          h(
            'div',
            { className: 'pptc-field' },
            h(SizeEditor, { value: draft.pageSize, onChange: (pageSize) => patch({ ...draft, pageSize }), t }),
          ),
          h(
            'div',
            { className: 'pptc-field' },
            h('div', { className: 'pptc-fieldhead' }, h('span', { className: 'pptc-label' }, t('prefs.styles'))),
            h(Chips, {
              values: Object.entries(STYLE_LABELS),
              current: draft.styles,
              onToggle: (value) => toggle('styles', value),
            }),
            h(
              'div',
              { className: 'pptc-row', style: { marginTop: 12 } },
              h('span', { className: 'pptc-muted' }, t('prefs.defaultStyle')),
              h(
                'select',
                {
                  className: 'pptc-input',
                  style: { width: 170 },
                  value: draft.defaultStyle,
                  onChange: (event) => patch({ ...draft, defaultStyle: event.target.value }),
                },
                draft.styles.map((value) => h('option', { key: value, value }, STYLE_LABELS[value])),
              ),
            ),
          ),
          h(
            'div',
            { className: 'pptc-field' },
            h('div', { className: 'pptc-fieldhead' }, h('span', { className: 'pptc-label' }, t('prefs.depth'))),
            DEPTH_OPTIONS.map(([value, label, desc]) =>
              h(Option, {
                key: value,
                on: draft.depth === value,
                label,
                desc,
                onClick: () => patch({ ...draft, depth: value }),
              }),
            ),
          ),
          h(TemplateCard, { draft, patch, t, notify }),
          h(
            'div',
            { className: 'pptc-field' },
            h(
              'div',
              { className: 'pptc-fieldhead' },
              h('span', { className: 'pptc-label' }, t('prefs.font')),
              h('span', { className: 'pptc-muted', style: { fontSize: 12 } }, t('prefs.fontHint')),
            ),
            h(Chips, {
              values: Object.entries(FONT_LABELS),
              current: [draft.fontSet || 'modern'],
              onToggle: (value) => patch({ ...draft, fontSet: value }),
            }),
          ),
          h(
            'div',
            { className: 'pptc-field' },
            h(
              'div',
              { className: 'pptc-fieldhead' },
              h('span', { className: 'pptc-label' }, t('prefs.reasoning')),
              h('span', { className: 'pptc-muted', style: { fontSize: 12 } }, t('prefs.reasoningHint')),
            ),
            h(
              'button',
              {
                type: 'button',
                role: 'switch',
                'aria-checked': draft.reasoningChinese !== false ? 'true' : 'false',
                className: 'pptc-switch',
                'data-on': draft.reasoningChinese !== false ? 'true' : 'false',
                onClick: () => patch({ ...draft, reasoningChinese: draft.reasoningChinese === false }),
              },
              h('span', { className: 'pptc-knob' }),
              h('span', null, draft.reasoningChinese !== false ? t('switch.on') : t('switch.off')),
            ),
          ),
          h(
            'div',
            { className: 'pptc-field' },
            h(
              'div',
              { className: 'pptc-fieldhead' },
              h('span', { className: 'pptc-label' }, t('prefs.autoPersonal')),
              h('span', { className: 'pptc-muted', style: { fontSize: 12 } }, t('prefs.autoPersonalHint')),
            ),
            h(
              'button',
              {
                type: 'button',
                role: 'switch',
                'aria-checked': draft.autoPersonal !== false ? 'true' : 'false',
                className: 'pptc-switch',
                'data-on': draft.autoPersonal !== false ? 'true' : 'false',
                onClick: () => patch({ ...draft, autoPersonal: draft.autoPersonal === false }),
              },
              h('span', { className: 'pptc-knob' }),
              h('span', null, draft.autoPersonal !== false ? t('switch.on') : t('switch.off')),
            ),
          ),
          h(
            'div',
            { className: 'pptc-field' },
            h(
              'div',
              { className: 'pptc-fieldhead' },
              h('span', { className: 'pptc-label' }, t('prefs.autoHistory')),
              h('span', { className: 'pptc-muted', style: { fontSize: 12 } }, t('prefs.autoHistoryHint')),
            ),
            h(
              'button',
              {
                type: 'button',
                role: 'switch',
                'aria-checked': draft.autoHistory !== false ? 'true' : 'false',
                className: 'pptc-switch',
                'data-on': draft.autoHistory !== false ? 'true' : 'false',
                onClick: () => patch({ ...draft, autoHistory: draft.autoHistory === false }),
              },
              h('span', { className: 'pptc-knob' }),
              h('span', null, draft.autoHistory !== false ? t('switch.on') : t('switch.off')),
            ),
          ),
          h(
            'div',
            { className: 'pptc-field' },
            h('div', { className: 'pptc-fieldhead' }, h('span', { className: 'pptc-label' }, t('prefs.memoryMode'))),
            MEMORY_OPTIONS.map(([value, label, desc]) =>
              h(Option, {
                key: value,
                on: draft.memoryConfirm === value,
                label,
                desc,
                onClick: () => patch({ ...draft, memoryConfirm: value }),
              }),
            ),
          ),
          h(
            'div',
            { className: 'pptc-field' },
            h(
              'div',
              { className: 'pptc-fieldhead' },
              h('span', { className: 'pptc-label' }, t('prefs.limit')),
              h('span', { className: 'pptc-muted', style: { fontSize: 12 } }, t('prefs.limitHint')),
            ),
            h('input', {
              className: 'pptc-input',
              style: { width: 120 },
              type: 'number',
              min: 5,
              max: 200,
              value: draft.memoryLimit,
              onChange: (event) => patch({ ...draft, memoryLimit: Number(event.target.value) }),
            }),
          ),
          h(
            'div',
            { className: 'pptc-field' },
            h(
              'div',
              { className: 'pptc-fieldhead' },
              h('span', { className: 'pptc-label' }, t('prefs.prompt')),
              h('span', { className: 'pptc-muted', style: { fontSize: 12 } }, t('prefs.promptHint')),
            ),
            h('textarea', {
              className: 'pptc-textarea',
              value: draft.promptTemplate,
              maxLength: 6000,
              onChange: (event) => patch({ ...draft, promptTemplate: event.target.value }),
            }),
          ),
        ),
      )
    }

    function UpdateCard({ state, t, notify }) {
      const [busy, setBusy] = useState(false)
      const [result, setResult] = useState(null)
      const [error, setError] = useState('')
      const [notesOpen, setNotesOpen] = useState(false)

      const check = async () => {
        setBusy(true)
        setError('')
        setResult(null)
        setNotesOpen(false)
        try {
          const data = await api('/update/check', {})
          setResult(data)
          if (!data.hasUpdate) notify(t('update.latest'), 'ok')
        } catch (err) {
          setError(err.message)
        } finally {
          setBusy(false)
        }
      }

      return h(
        'div',
        { className: 'pptc-card' },
        h(
          'div',
          { className: 'pptc-cardhead' },
          h('span', { className: 'pptc-cardtitle' }, t('update.title')),
          h('span', { className: 'pptc-tag' }, t('update.current', { v: APP_VERSION })),
        ),
        h('div', { className: 'pptc-muted', style: { fontSize: 12, marginBottom: 8 } }, t('update.hint', { v: APP_VERSION })),
        h(
          'button',
          { type: 'button', className: 'pptc-btn pptc-btn-primary', disabled: busy, onClick: check },
          busy ? t('update.checking') : t('update.check'),
        ),
        result
          ? h(
              'div',
              { className: 'pptc-updateResult' },
              h(
                'div',
                { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
                h(
                  'span',
                  {
                    style: {
                      fontWeight: 600,
                      color: result.hasUpdate
                        ? 'var(--dsw-alias-state-success-primary)'
                        : 'var(--dsw-alias-label-primary)',
                    },
                  },
                  result.hasUpdate ? t('update.available', { v: result.latest }) : t('update.upToDate', { v: result.current }),
                ),
                result.prerelease
                  ? h('span', { className: 'pptc-badge', 'data-kind': 'deck' }, t('update.prerelease'))
                  : null,
              ),
              h(
                'div',
                { className: 'pptc-muted', style: { fontSize: 12 } },
                t('update.versionRow', { current: result.current, latest: result.latest || result.current }),
              ),
              result.publishedAt
                ? h(
                    'div',
                    { className: 'pptc-muted', style: { fontSize: 12 } },
                    t('update.published', { date: formatDay(Date.parse(result.publishedAt) || Date.now()) }),
                  )
                : null,
              result.assetName
                ? h(
                    'div',
                    { className: 'pptc-muted', style: { fontSize: 12 } },
                    t('update.asset', {
                      name: result.assetName,
                      size: result.assetSize ? Math.round(result.assetSize / 1024) : '?',
                    }),
                  )
                : null,
              result.downloadUrl
                ? h(
                    'a',
                    { className: 'pptc-link', href: result.downloadUrl, target: '_blank', rel: 'noreferrer' },
                    t('update.download'),
                  )
                : null,
              result.notes
                ? h(
                    'div',
                    { className: 'pptc-updateNotes' },
                    h(
                      'button',
                      {
                        type: 'button',
                        className: 'pptc-btn pptc-btn-ghost',
                        style: { padding: '2px 6px' },
                        onClick: () => setNotesOpen((value) => !value),
                      },
                      `${t('update.notes')} ${notesOpen ? '▲' : '▼'}`,
                    ),
                    notesOpen ? h('pre', { className: 'pptc-preview', style: { maxHeight: 240 } }, result.notes) : null,
                  )
                : null,
            )
          : null,
        error ? h('div', { style: { marginTop: 8 } }, h(Banner, { kind: 'error' }, error)) : null,
      )
    }

    function DeckTab({ state, t, reload, notify }) {
      const deck = state.deck
      const [editing, setEditing] = useState(-1)
      const [confirmDelete, setConfirmDelete] = useState(-1)
      const [templates, setTemplates] = useState([])
      const [importOpen, setImportOpen] = useState(false)
      const [importName, setImportName] = useState('')
      const [importBusy, setImportBusy] = useState(false)
      const [kindDraft, setKindDraft] = useState('content')

      useEffect(() => {
        api('/templates')
          .then((data) => {
            const list = ((data && data.items) || []).filter((item) => item.type === 'pptx')
            setTemplates(list)
            setImportName((current) => current || (list[0] && list[0].name) || '')
          })
          .catch(() => setTemplates([]))
      }, [])

      const doImport = async () => {
        if (!importName) {
          notify(t('deck.importNone'))
          return
        }
        setImportBusy(true)
        try {
          await api('/deck/import', { name: importName })
          notify(t('deck.imported'), 'ok')
          setImportOpen(false)
          await reload()
        } catch (err) {
          notify(err.message)
        } finally {
          setImportBusy(false)
        }
      }

      const addPage = async () => {
        setImportBusy(true)
        try {
          await api('/deck/revise', { op: 'add', changes: { title: t('deck.newPageTitle'), bullets: [] } })
          notify(t('deck.added'), 'ok')
          await reload()
        } catch (err) {
          notify(err.message)
        } finally {
          setImportBusy(false)
        }
      }

      const importer = (hint) =>
        h(
          'div',
          { className: 'pptc-importBox' },
          h('div', { className: 'pptc-muted', style: { fontSize: 12 } }, hint),
          templates.length === 0
            ? h('div', { className: 'pptc-muted', style: { fontSize: 12 } }, t('deck.importEmpty'))
            : h(
                'div',
                { className: 'pptc-row', style: { gap: 8, flexWrap: 'wrap' } },
                h(
                  'select',
                  {
                    className: 'pptc-input',
                    style: { flex: '1 1 200px' },
                    value: importName,
                    onChange: (event) => setImportName(event.target.value),
                  },
                  templates.map((item) => h('option', { key: item.name, value: item.name }, item.label)),
                ),
                h(
                  'button',
                  { type: 'button', className: 'pptc-btn pptc-btn-primary', disabled: importBusy, onClick: doImport },
                  importBusy ? '…' : t('deck.importGo'),
                ),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'pptc-btn pptc-btn-ghost',
                    onClick: () => {
                      api('/templates')
                        .then((data) => {
                          const list = ((data && data.items) || []).filter((item) => item.type === 'pptx')
                          setTemplates(list)
                          setImportName((current) => (list.some((item) => item.name === current) ? current : (list[0] && list[0].name) || ''))
                        })
                        .catch((err) => notify(err.message))
                    },
                  },
                  t('deck.importRefresh'),
                ),
              ),
        )
      const [title, setTitle] = useState('')
      const [bullets, setBullets] = useState('')
      const [extra, setExtra] = useState('')
      const [note, setNote] = useState('')
      const [busy, setBusy] = useState(false)

      if (!deck) {
        return h(
          'div',
          { className: 'pptc-card' },
          h('div', { className: 'pptc-cardhead' }, h('span', { className: 'pptc-cardtitle' }, t('deck.title'))),
          h('div', { className: 'pptc-muted', style: { marginBottom: 10 } }, t('deck.empty')),
          importer(t('deck.importHint')),
        )
      }

      const slides = deck.slides || []
      const open = (index) => {
        const slide = slides[index] || {}
        const raw = { ...slide }
        delete raw.kind
        delete raw.title
        delete raw.subtitle
        delete raw.note
        delete raw.bullets
        setEditing(index)
        setKindDraft(slide.kind || 'content')
        setTitle(slide.title || '')
        setBullets((slide.bullets || []).join('\n'))
        setNote(slide.note || '')
        setExtra(JSON.stringify(raw, null, 2))
      }

      const save = async () => {
        let parsed
        try {
          parsed = extra.trim() ? JSON.parse(extra) : {}
        } catch {
          notify(t('deck.jsonError'))
          return
        }
        setBusy(true)
        try {
          const data = await api('/deck/revise', {
            page: editing + 1,
            changes: {
              ...parsed,
              kind: kindDraft,
              title,
              bullets: bullets.split('\n').map((line) => line.trim()).filter(Boolean),
              note,
            },
          })
          notify(t('deck.saved'), 'ok')
          if (data) {
            setEditing(-1)
            await reload()
          }
        } catch (err) {
          notify(err.message)
        } finally {
          setBusy(false)
        }
      }

      const remove = async (index) => {
        setBusy(true)
        try {
          await api('/deck/revise', { page: index + 1, op: 'delete', changes: {} })
          notify(t('deck.deleted'), 'ok')
          await reload()
        } catch (err) {
          notify(err.message)
        } finally {
          setBusy(false)
        }
      }

      return h(
        'div',
        null,
        h(
          'div',
          { className: 'pptc-card' },
          h(
            'div',
            { className: 'pptc-cardhead' },
            h('span', { className: 'pptc-cardtitle' }, deck.title || '—'),
            h('span', { className: 'pptc-tag' }, t('deck.revision', { n: deck.revision || 1 })),
          ),
          h(
            'div',
            { className: 'pptc-muted', style: { fontSize: 12 } },
            t('deck.meta', {
              pages: slides.length + 1,
              time: formatDay(deck.updatedAt || deck.createdAt),
            }),
          ),
          deck.fileName
            ? h(
                'div',
                { style: { marginTop: 8 } },
                h(
                  'a',
                  {
                    className: 'pptc-link',
                    href: `/api/ppt-companion/files/${encodeURIComponent(deck.fileName)}`,
                    target: '_blank',
                    rel: 'noreferrer',
                  },
                  deck.fileName,
                ),
              )
            : null,
        ),
        h(
          'div',
          { className: 'pptc-card' },
          h('div', { className: 'pptc-cardhead' }, h('span', { className: 'pptc-cardtitle' }, t('deck.pages'))),
          slides.map((slide, index) =>
            h(
              'div',
              { className: 'pptc-deckRow', key: index, 'data-open': editing === index ? 'true' : 'false' },
              h(
                'div',
                { className: 'pptc-deckHead' },
                h('span', { className: 'pptc-mono' }, String(index + 1).padStart(2, '0')),
                h('span', { className: 'pptc-deckTitle' }, slide.title || t('deck.untitled')),
                h('span', { className: 'pptc-badge', 'data-kind': 'note' }, slide.kind || 'content'),
                h(
                  'button',
                  {
                    type: 'button',
                    className: 'pptc-btn pptc-btn-ghost pptc-btnSm',
                    onClick: () => (editing === index ? setEditing(-1) : open(index)),
                  },
                  editing === index ? t('deck.collapse') : t('deck.edit'),
                ),
                confirmDelete === index
                  ? h(
                      'div',
                      { className: 'pptc-row', style: { gap: 6 } },
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'pptc-btn pptc-btn-danger pptc-btnSm',
                          disabled: busy,
                          onClick: async () => {
                            setConfirmDelete(-1)
                            await remove(index)
                          },
                        },
                        t('deck.deleteConfirm'),
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'pptc-btn pptc-btn-ghost pptc-btnSm',
                          disabled: busy,
                          onClick: () => setConfirmDelete(-1),
                        },
                        t('deck.deleteCancel'),
                      ),
                    )
                  : h(
                      'button',
                      {
                        type: 'button',
                        className: 'pptc-btn pptc-btn-ghost pptc-btnSm pptc-btn-danger',
                        disabled: busy,
                        onClick: () => setConfirmDelete(index),
                      },
                      t('deck.delete'),
                    ),
              ),
              editing === index
                ? h(
                    'div',
                    { className: 'pptc-deckEditor' },
                    h(
                      'div',
                      { className: 'pptc-field' },
                      h('span', { className: 'pptc-label' }, t('deck.fieldKind')),
                      h(
                        'select',
                        {
                          className: 'pptc-input',
                          value: kindDraft,
                          onChange: (event) => setKindDraft(event.target.value),
                        },
                        Object.entries(KIND_LABELS).map(([value, label]) =>
                          h('option', { key: value, value }, label),
                        ),
                      ),
                    ),
                    h(
                      'div',
                      { className: 'pptc-field' },
                      h('span', { className: 'pptc-label' }, t('deck.fieldTitle')),
                      h('input', {
                        className: 'pptc-input',
                        value: title,
                        onChange: (event) => setTitle(event.target.value),
                      }),
                    ),
                    h(
                      'div',
                      { className: 'pptc-field' },
                      h('span', { className: 'pptc-label' }, t('deck.fieldBullets')),
                      h('textarea', {
                        className: 'pptc-input',
                        rows: 4,
                        value: bullets,
                        onChange: (event) => setBullets(event.target.value),
                      }),
                    ),
                    h(
                      'div',
                      { className: 'pptc-field' },
                      h('span', { className: 'pptc-label' }, t('deck.fieldExtra')),
                      h('textarea', {
                        className: 'pptc-input pptc-mono',
                        rows: 6,
                        value: extra,
                        onChange: (event) => setExtra(event.target.value),
                      }),
                    ),
                    h(
                      'div',
                      { className: 'pptc-field' },
                      h('span', { className: 'pptc-label' }, t('deck.fieldNote')),
                      h('textarea', {
                        className: 'pptc-input',
                        rows: 3,
                        value: note,
                        onChange: (event) => setNote(event.target.value),
                      }),
                    ),
                    h(
                      'div',
                      { className: 'pptc-row' },
                      h(
                        'button',
                        { type: 'button', className: 'pptc-btn pptc-btn-primary', disabled: busy, onClick: save },
                        busy ? '…' : t('deck.save'),
                      ),
                      h(
                        'button',
                        { type: 'button', className: 'pptc-btn pptc-btn-ghost', onClick: () => setEditing(-1) },
                        t('deck.cancel'),
                      ),
                    ),
                  )
                : null,
            ),
          ),
        ),
      )
    }

    function SettingsTab({ state, t, reload, notify }) {
      const [preview, setPreview] = useState('')
      const [busy, setBusy] = useState(false)
      const [confirmName, setConfirmName] = useState('')
      const personaName = state.persona ? state.persona.name : ''

      async function loadPreview() {
        setBusy(true)
        try {
          const data = await api('/prompt')
          setPreview(data.text || '')
        } catch (err) {
          notify(err.message)
        } finally {
          setBusy(false)
        }
      }

      async function reset() {
        setBusy(true)
        try {
          await api('/reset', { name: confirmName.trim() })
          setConfirmName('')
          notify(t('settings.resetDone'), 'ok')
          await reload()
        } catch (err) {
          notify(err.message)
        } finally {
          setBusy(false)
        }
      }

      const history = [...state.history].slice(-5).reverse()
      const matched = confirmName.trim() === personaName && personaName
      return h(
        'div',
        null,
        h(
          'div',
          { className: 'pptc-card' },
          h('div', { className: 'pptc-cardhead' }, h('span', { className: 'pptc-cardtitle' }, t('settings.storage'))),
          h(
            'dl',
            { className: 'pptc-kv' },
            h('dt', null, t('settings.dataDir')),
            h('dd', null, h('span', { className: 'pptc-mono' }, state.dataDir || '—')),
            h('dt', null, t('settings.version')),
            h('dd', null, `v${state.version}`),
            h('dt', null, t('settings.memoryCount')),
            h('dd', null, String(state.memories.length)),
            h('dt', null, t('settings.pending')),
            h('dd', null, String(state.proposals.length)),
          ),
        ),
        h(
          'div',
          { className: 'pptc-card' },
          h(
            'div',
            { className: 'pptc-cardhead' },
            h('span', { className: 'pptc-cardtitle' }, t('settings.promptPreview')),
            h(
              'button',
              { type: 'button', className: 'pptc-btn', disabled: busy, onClick: loadPreview },
              t('settings.refresh'),
            ),
          ),
          preview
            ? h('pre', { className: 'pptc-preview' }, preview)
            : h('div', { className: 'pptc-muted', style: { fontSize: 12 } }, '—'),
        ),
        h(
          'div',
          { className: 'pptc-card' },
          h('div', { className: 'pptc-cardhead' }, h('span', { className: 'pptc-cardtitle' }, t('settings.history'))),
          history.length
            ? h(
                'div',
                { className: 'pptc-list' },
                history.map((item) =>
                  h(
                    'div',
                    { className: 'pptc-item', key: item.id },
                    h(
                      'div',
                      { className: 'pptc-itemBody' },
                      h(
                        'div',
                        { className: 'pptc-itemText' },
                        `${t(`field.${item.field}`)}：${formatValue(item.field, item.from, t)} → ${formatValue(item.field, item.to, t)}`,
                      ),
                      h('div', { className: 'pptc-itemMeta' }, formatDay(item.at)),
                    ),
                  ),
                ),
              )
            : h('div', { className: 'pptc-muted' }, t('settings.historyEmpty')),
        ),
        h(
          'div',
          { className: 'pptc-card' },
          h('div', { className: 'pptc-cardhead' }, h('span', { className: 'pptc-cardtitle' }, t('settings.reset'))),
          h('div', { className: 'pptc-muted', style: { fontSize: 12, marginBottom: 10 } }, t('settings.resetHint')),
          h('input', {
            className: 'pptc-input',
            value: confirmName,
            placeholder: t('settings.resetPlaceholder', { name: personaName }),
            onChange: (event) => setConfirmName(event.target.value),
          }),
          h(
            'div',
            { style: { marginTop: 10, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' } },
            h(
              'button',
              { type: 'button', className: 'pptc-btn pptc-btn-danger', disabled: busy || !matched, onClick: reset },
              t('settings.reset'),
            ),
            h(
              'span',
              { className: 'pptc-muted', style: { fontSize: 12 } },
              confirmName.trim() && !matched ? t('settings.resetMismatch') : matched ? t('settings.resetReady') : '',
            ),
          ),
        ),
        h(UpdateCard, { state, t, notify }),
        h(
          'div',
          { className: 'pptc-card' },
          h(
            'div',
            { className: 'pptc-cardhead' },
            h('span', { className: 'pptc-cardtitle' }, t('settings.about')),
            h('span', { className: 'pptc-tag' }, t('update.current', { v: APP_VERSION })),
          ),
          h('div', { className: 'pptc-muted', style: { fontSize: 12, lineHeight: 1.7 } }, t('settings.aboutBody')),
          h(
            'dl',
            { className: 'pptc-kv' },
            h('dt', null, t('settings.aboutName')),
            h('dd', null, 'dsh-PPT-Assistant'),
            h('dt', null, t('settings.aboutVersion')),
            h('dd', null, `V${APP_VERSION}`),
            h('dt', null, t('settings.aboutData')),
            h('dd', null, t('settings.aboutDataValue')),
          ),
          h(
            'ul',
            { className: 'pptc-featureList' },
            ['aboutFeature1', 'aboutFeature2', 'aboutFeature3', 'aboutFeature4', 'aboutFeature5'].map((key) =>
              h('li', { key }, t(`settings.${key}`)),
            ),
          ),
          h(
            'div',
            { className: 'pptc-starBox' },
            h('div', { className: 'pptc-muted', style: { fontSize: 12, lineHeight: 1.6 } }, t('star.line')),
            h(
              'a',
              {
                className: 'pptc-btn pptc-btn-primary',
                href: REPO_URL,
                target: '_blank',
                rel: 'noreferrer',
              },
              `★ ${t('star.button')}`,
            ),
          ),
        ),
      )
    }

    function SettingsPage() {
      const ctx = useCtx()
      const t = useLang(ctx)
      const { state, error, load } = usePluginState()
      const [tab, setTab] = useState('persona')
      const [toast, setToast] = useState(null)
      const timer = useRef(null)

      const notify = (message, kind) => {
        setToast({ message, kind: kind || 'error' })
        if (timer.current) clearTimeout(timer.current)
        timer.current = setTimeout(() => setToast(null), 3200)
      }
      useEffect(() => () => timer.current && clearTimeout(timer.current), [])

      if (!state) {
        return h('div', { className: 'pptc-root' }, h(Styles, null), h('div', { className: 'pptc-inner' }, error ? h(Banner, { kind: 'error' }, error) : h('div', { className: 'pptc-muted' }, t('loading'))))
      }

      if (!state.persona) {
        return h(
          'div',
          { className: 'pptc-root' },
          h(Styles, null),
          h(
            'div',
            { className: 'pptc-inner' },
            h(
              'div',
              { className: 'pptc-head' },
              h(
                'div',
                null,
                h('div', { className: 'pptc-title' }, t('pageTitle')),
                h('div', { className: 'pptc-sub' }, t('pageSub')),
              ),
              h('span', { className: 'pptc-tag' }, t('tagPending')),
            ),
            h('div', { style: { marginTop: 18 } }, h(Wizard, { prefs: state.preferences, t, onDone: load })),
            toast ? h('div', { style: { marginTop: 12 } }, h(Banner, { kind: toast.kind }, toast.message)) : null,
          ),
        )
      }

      const tabs = ['persona', 'memory', 'deck', 'prefs', 'guide', 'settings']
      return h(
        'div',
        { className: 'pptc-root' },
        h(Styles, null),
        h(
          'div',
          { className: 'pptc-inner' },
          h(
            'div',
            { className: 'pptc-head' },
            h(
              'div',
              null,
              h('div', { className: 'pptc-title' }, t('pageTitle')),
              h('div', { className: 'pptc-sub' }, t('pageSub')),
            ),
            h(
              'span',
              { className: 'pptc-tag', 'data-locked': 'true' },
              `🔒 ${state.persona.name} · ${USER_TYPE_LABELS[state.preferences.userType] || '其他'}`,
            ),
          ),
          h(
            'div',
            { className: 'pptc-tabs', role: 'tablist' },
            tabs.map((key) =>
              h(
                'button',
                {
                  key,
                  type: 'button',
                  role: 'tab',
                  'aria-selected': tab === key ? 'true' : 'false',
                  className: 'pptc-tab',
                  'data-on': tab === key ? 'true' : 'false',
                  onClick: () => setTab(key),
                },
                t(`tabs.${key}`),
              ),
            ),
          ),
          tab === 'persona'
            ? h(PersonaTab, { state, t, reload: load, notify })
            : tab === 'memory'
              ? h(MemoryTab, { state, t, reload: load, notify })
              : tab === 'deck'
                ? h(DeckTab, { state, t, reload: load, notify })
              : tab === 'prefs'
                ? h(PreferencesTab, { state, t, reload: load, notify })
                : tab === 'guide'
                  ? h(GuideTab, { state, t })
                  : h(SettingsTab, { state, t, reload: load, notify }),
          toast ? h('div', { style: { marginTop: 12 } }, h(Banner, { kind: toast.kind }, toast.message)) : null,
        ),
      )
    }

    function Overlay() {
      const ctx = useCtx()
      const t = useLang(ctx)
      const { state, load } = usePluginState()
      const [dismissed, setDismissed] = useState('')
      const [busy, setBusy] = useState(false)
      const [setupHidden, setSetupHidden] = useState(() => {
        try {
          return window.localStorage.getItem(`${NS}:hide-setup`) === '1'
        } catch {
          return false
        }
      })

      useEffect(() => {
        const tick = () => {
          if (typeof document !== 'undefined' && document.hidden) return
          load()
        }
        const id = window.setInterval(tick, 15000)
        const onVisible = () => {
          if (typeof document === 'undefined' || !document.hidden) load()
        }
        window.addEventListener('focus', onVisible)
        document.addEventListener('visibilitychange', onVisible)
        return () => {
          window.clearInterval(id)
          window.removeEventListener('focus', onVisible)
          document.removeEventListener('visibilitychange', onVisible)
        }
      }, [load])

      const proposals = state?.proposals || []
      const signature = proposals
        .map((item) => item.id)
        .sort()
        .join('|')
      const showSheet = proposals.length > 0 && signature !== dismissed
      const showPill = proposals.length > 0 && !showSheet

      const act = async (id, action) => {
        const remaining = proposals
          .filter((item) => item.id !== id)
          .map((item) => item.id)
          .sort()
          .join('|')
        setBusy(true)
        try {
          await api(`/proposals/${id}/${action}`, {})
          setDismissed(remaining)
          await load()
        } catch {
          /* 失败时保持面板，下一次轮询会刷新状态 */
        } finally {
          setBusy(false)
        }
      }

      const confirmAll = async () => {
        setBusy(true)
        try {
          for (const item of proposals) {
            await api(`/proposals/${item.id}/confirm`, {})
          }
          setDismissed('')
          await load()
        } catch {
          /* 忽略单条失败 */
        } finally {
          setBusy(false)
        }
      }

      const hideSetup = () => {
        setSetupHidden(true)
        try {
          window.localStorage.setItem(`${NS}:hide-setup`, '1')
        } catch {}
      }

      if (!state) return null
      const showSetup = !state.persona && !setupHidden

      return h(
        'div',
        { className: 'pptc-overlay' },
        h(Styles, null),
        showSheet ? h('div', { className: 'pptc-backdrop', onClick: () => setDismissed(signature) }) : null,
        showSheet
          ? h(
              'div',
              { className: 'pptc-sheetWrap' },
              h(
                'div',
                { className: 'pptc-sheet', role: 'dialog', 'aria-label': t('sheet.title') },
                h('div', { className: 'pptc-grip' }),
                h(
                  'div',
                  { className: 'pptc-sheetHead' },
                  h('span', { className: 'pptc-sheetTitle' }, t('sheet.title')),
                  h('span', { className: 'pptc-badge' }, t('sheet.count', { n: proposals.length })),
                ),
                h(
                  'div',
                  { className: 'pptc-sheetList' },
                  proposals.map((proposal) =>
                    h(
                      'div',
                      { className: 'pptc-sheetItem', key: proposal.id },
                      h('div', { className: 'pptc-itemText' }, proposal.content),
                      h(
                        'div',
                        { className: 'pptc-itemMeta' },
                        proposal.kind === 'preference'
                          ? h('span', { className: 'pptc-badge' }, t(`field.${proposal.field}`))
                          : h(
                              'span',
                              { className: 'pptc-badge', 'data-kind': proposal.memoryKind },
                              MEMORY_KIND_LABELS[proposal.memoryKind] || '其他',
                            ),
                        proposal.page ? h('span', null, t('memory.pageTag', { n: proposal.page })) : null,
                        h('span', null, formatDay(proposal.createdAt)),
                      ),
                      h(
                        'div',
                        { className: 'pptc-sheetActions' },
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'pptc-btn pptc-btn-success',
                            disabled: busy,
                            onClick: () => act(proposal.id, 'confirm'),
                          },
                          t('sheet.confirm'),
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'pptc-btn pptc-btn-ghost',
                            disabled: busy,
                            onClick: () => act(proposal.id, 'dismiss'),
                          },
                          t('sheet.dismiss'),
                        ),
                      ),
                    ),
                  ),
                ),
                h(
                  'div',
                  { className: 'pptc-sheetFoot' },
                  h(
                    'button',
                    { type: 'button', className: 'pptc-btn pptc-btn-ghost', onClick: () => setDismissed(signature) },
                    t('sheet.later'),
                  ),
                  proposals.length > 1
                    ? h(
                        'button',
                        { type: 'button', className: 'pptc-btn pptc-btn-success', disabled: busy, onClick: confirmAll },
                        t('sheet.confirmAll', { n: proposals.length }),
                      )
                    : null,
                ),
              ),
            )
          : null,
        showPill
          ? h(
              'button',
              { type: 'button', className: 'pptc-pill', onClick: () => setDismissed('') },
              t('sheet.pill'),
              h('span', { className: 'pptc-count' }, proposals.length),
            )
          : null,
        showSetup
          ? h(
              'div',
              { className: 'pptc-toast' },
              h('span', { className: 'pptc-toastText' }, t('toast.setup')),
              h('button', { type: 'button', className: 'pptc-btn pptc-btn-ghost', onClick: hideSetup, 'aria-label': t('sheet.dismiss') }, '✕'),
            )
          : null,
      )
    }

    function NavIcon() {
      return h(
        'svg',
        { width: 16, height: 16, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true' },
        h('rect', { x: 2.5, y: 4.5, width: 19, height: 13, rx: 2.2, stroke: 'currentColor', strokeWidth: 1.5 }),
        h('rect', { x: 6, y: 8, width: 6, height: 1.6, rx: 0.8, fill: 'currentColor' }),
        h('rect', { x: 6, y: 11.4, width: 10, height: 1.4, rx: 0.7, fill: 'currentColor', opacity: 0.55 }),
        h('rect', { x: 9, y: 19, width: 6, height: 2, rx: 1, fill: 'currentColor' }),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        const wrap = (Component) => (props) => h(Ctx.Provider, { value: ctx }, h(Boundary, null, h(Component, props)))
        ctx.slots.inject('settings.section', () =>
          ctx.slots.register(
            { name: 'settings.section', id: NS, order: 32, label: () => makeT(localeId(ctx).toLowerCase().startsWith('zh') ? 'zh' : 'en')('nav') },
            wrap(SettingsPage),
          ),
        )
        ctx.slots.inject('settings.section.icon', () =>
          ctx.slots.register({ name: 'settings.section.icon', id: NS, order: 32 }, NavIcon),
        )
        ctx.slots.inject('shell.overlay', () =>
          ctx.slots.register({ name: 'shell.overlay', id: `${NS}-sheet`, order: 60 }, wrap(Overlay)),
        )
      },
    }
  },
})
