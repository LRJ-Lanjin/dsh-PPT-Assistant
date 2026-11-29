# dsh-PPT-Assistant

给 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 的 PPT 插件：记得你的偏好和过往，一句话出 .pptx。

![底部确认面板](preview/底部确认面板.png)

## 写在前面

这个插件最初是给我老师做的。

她教语文，课件做得认真，但很慢——一节课几十页，找图、排版、把重点句一句句拆开讲。我跟她提过用 AI，她试了两回就放下了：DSH 要开工作区、要会写提示词、还得自己整理大纲，对不熟 AI 的人来说门槛不低。

所以我想做一件事：把她每次都要重讲一遍的口味记住——暗底、朱红点缀、宋体标题、每页要口播稿——之后她只要说「做一份《我与地坛》第一课时」，剩下的我来。

后来发现，需要这个的不只她一个。老师、学生、做汇报的人，都在重复「打开 AI → 解释一遍自己 → 拿到大纲 → 自己排版」的循环。

于是我把它放出来。你不用会写提示词，不用记参数，先把 10 个问题答完，之后每个字都算数。

如果它能帮你省下一个晚上，那它就没白做。

—— 澜鲸

## 仓库里有什么

| 目录 | 作用 |
| --- | --- |
| `ppt-companion/` | 插件本体（包名 `@local/dsh-ppt-assistant`，当前 V0.4.1） |
| `ppt-preset/` | 「PPT 制作」Agent 预设（可选，让出稿更聚焦） |
| `preview/` | 界面截图 |

## 安装

需要 DSH 0.2.3-alpha.2 起的 Web profile，Node >= 22。

1. 下载 [最新 Release](../../releases/latest) 里的 `dsh-PPT-Assistant-0.4.1.zip`，解压后是一个 `dsh-PPT-Assistant-0.4.1/` 目录（或直接 `git clone` 本仓库）。
2. 进入 `ppt-companion/`（压缩包解压后位于 `dsh-PPT-Assistant-0.4.1/ppt-companion/`），执行 `npm install`（安装 pptxgenjs）。
3. DSH → **设置 → 插件管理 → 添加插件 → 本地目录**，选 `ppt-companion/`，启用。
4. （可选）同样方式安装 `ppt-preset/`，新会话顶部就会多出「PPT 制作」预设。
5. 打开 **设置 → dsh-PPT-Assistant**，按 10 个问题完成初始设置。

> 已经装过更早版本的，安装新目录前先移除旧插件；记忆数据在 `$DSH_HOME/data/ppt-companion/`，不会丢。

## 用起来

- 直接说：「做一份给初二学生的 10 页光合作用课件，风格活泼点」。
- 模型会先确认 1–2 个缺失信息，然后调用 `ppt_generate` 出 `.pptx`。
- 成品同时写到当前工作区的 `PPT成品/` 和插件数据目录的 `files/`。
- 偏好类记忆会从底部弹面板确认；生日、称呼这类个人信息直接记住。

## 记忆与隐私

全部存在本机 `$DSH_HOME/data/ppt-companion/`（JSON + 上传的参考文件），不上传任何服务器。

## 版本与更新

- 语义版本：小功能升次版本，修 bug 升修订号。
- 当前 **V0.4.1**；正式发布 1.0.0。
- 检查更新：把 GitHub 仓库地址填进 `ppt-companion/lib/version.js` 的 `UPDATE_SOURCE`，设置页「检查更新」即可比对版本并展开更新内容（支持 GitHub Releases 与 raw JSON）。

## 细节文档

插件的完整说明（四个分页、九/十问向导、记忆类型、工具、限制）在 [`ppt-companion/README.md`](ppt-companion/README.md)。

## 发布与维护

- 仓库配置（建库、认证、About/Topics、分支保护）见 [docs/REPO-SETUP.md](docs/REPO-SETUP.md)。
- 发布流程、产物、检查更新配置见 [docs/PUBLISHING.md](docs/PUBLISHING.md)。
- 每个版本的 Release 说明模板在 `RELEASE_NOTES_v<版本>.md`。
- 版本号改动要同步 `ppt-companion/lib/version.js` 与 `ppt-companion/package.json`。

## License

Apache-2.0，见 [LICENSE](LICENSE) 与 [NOTICE](NOTICE)。
