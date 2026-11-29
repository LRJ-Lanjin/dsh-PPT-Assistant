# PPT 制作 Agent 预设

把 standard 预设的插件列表照搬过来，只把人设换成「PPT 制作模式」，配合 `@local/dsh-ppt-assistant` 插件使用。

- 预设 id：`ppt`；显示名：`PPT 制作`
- 用法：新会话顶部预设选择器选「PPT 制作」，或 `/preset ppt`
- 该预设只额外加一段模式提示；人格、偏好、记忆、`ppt_generate` / `ppt_propose` 工具仍由插件提供，与 preset 无关

注意：`cordis.patch.yml` 里的插件列表取自 DSH 0.2.3-alpha.2 的 `@deepseek-ai/dsh-web-app/presets/standard.patch.yml`。升级 DSH 后若 standard 有增删，需要对照同步一次。
