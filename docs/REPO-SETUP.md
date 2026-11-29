# 仓库配置

从零把本地仓库接到 GitHub。第一次配置完整做一遍，之后只需维护版本。

## 1. 新建仓库

GitHub → **New repository**：

| 选项 | 选什么 |
| --- | --- |
| Repository name | `dsh-PPT-Assistant`（大小写随意，URL 不区分） |
| Description | `DeepSeek Harness 插件：锁定人格 + 长期记忆 + 偏好提示词，一句话生成可下载的 .pptx` |
| Visibility | **Public**（私有仓库的 Releases API 需要鉴权，插件的检查更新会失败） |
| Initialize | **全部不勾**（README / .gitignore / License 本地已有） |

## 2. 本地关联

仓库初始化后本地是 `main` 分支、已有提交，直接关联：

```bash
cd /root/projects/插件
git remote add origin https://github.com/<owner>/dsh-PPT-Assistant.git
git remote -v                      # 确认 remote 正确
git push -u origin main
```

如果远端建库时勾了 README，先 `git pull --rebase origin main` 再推。

## 3. 认证方式（二选一）

**SSH（推荐，长期不用换）**

```bash
ssh-keygen -t ed25519 -C "your@email.com"
cat ~/.ssh/id_ed25519.pub          # 加到 GitHub → Settings → SSH keys
git remote set-url origin git@github.com:<owner>/dsh-PPT-Assistant.git
ssh -T git@github.com              # 看到 Hi <name> 即成功
```

**HTTPS + Token**

```bash
# GitHub → Settings → Developer settings → Personal access tokens
# 勾 repo（或 fine-grained 只给这个仓库的 Contents: Read/Write）
git remote set-url origin https://<token>@github.com/<owner>/dsh-PPT-Assistant.git
```

## 4. 仓库设置清单（网页）

**About**（右上角齿轮）

- Description：同第 1 步
- Website：留空，或填插件文档页
- Topics：
  `deepseek-harness` `dsh-plugin` `pptx` `powerpoint` `presentation` `ai-agent` `memory`

**Features**（Settings → General）

- Issues：开
- Discussions：可选（有社区再开）
- Projects / Wiki / Sponsors：关，用不上

**Pull requests**

- 单人维护：允许 Merge / Squash；多人：只留 **Squash merging**
- 勾选 Automatically delete head branches

**Branches**（Settings → Branches）

- 可选加一条保护 `main`：Require a pull request before merging、禁止 force push
- 个人项目可以先不加，等有人协作再开

**Actions**

- 不配置 CI 也能发版；如果以后加，Settings → Actions → General 里把 Workflow permissions 设为 **Read repository contents**，需要写权限时再单独放开

## 5. 发布设置

- tag 规范：`v<版本>`，如 `v0.4.0`，必须与 `ppt-companion/lib/version.js` 的 `APP_VERSION` 一致
- Release 附件命名：`dsh-PPT-Assistant-<版本>.zip`
- 发布后确认仓库首页右侧出现 Releases，且 `/releases/latest` 指向该版本
- `UPDATE_SOURCE` 填仓库主页地址即可，插件会自动转 Releases API

## 6. 首次发布检查清单

- [ ] `git push -u origin main` 成功
- [ ] `git tag -a v0.4.0 -m "..." && git push origin v0.4.0` 成功
- [ ] 网页 Releases 建好版本，附件已上传
- [ ] `ppt-companion/lib/version.js` 的 `UPDATE_SOURCE` 已指向仓库并已推送
- [ ] 插件设置页「检查更新」显示「已是最新（V0.4.0）」

## 7. 以后每次发版

1. 改版本号：`ppt-companion/lib/version.js` + `ppt-companion/package.json`
2. 更新 `CHANGELOG.md`，写 `RELEASE_NOTES_v<版本>.md`
3. 构建 zip：

```bash
cd /root/projects/插件
zip -r release/dsh-PPT-Assistant-<版本>.zip ppt-companion ppt-preset README.md LICENSE \
  -x "*/node_modules/*" -x "*/PPT成品/*" -x "*/release/*"
sha256sum release/dsh-PPT-Assistant-<版本>.zip
```

4. `git add -A && git commit -m "chore: release v<版本>" && git push`
5. `git tag -a v<版本> -m "..." && git push origin v<版本>`
6. 网页 Releases → Draft → 选 tag → 粘贴说明 → 上传 zip → Publish
7. 用旧版本装上后点检查更新，确认能看到新版本

## 8. 常见问题

**push 被拒：`failed to push some refs`**
远端有你没有的提交（建库时勾了初始化文件）。`git pull --rebase origin main` 后重推。

**tag 已存在**
`git tag -d v0.4.0 && git push origin :refs/tags/v0.4.0` 删掉重打；已发布的 tag 不要改，直接发新版本。

**文件超过 100 MB**
GitHub 拒收。本项目不应出现：`node_modules/`、`PPT成品/`、`release/` 都已在 `.gitignore`。

**私有仓库检查更新失败**
未登录的 GitHub API 访问私有仓库返回 404。要么仓库设为 Public，要么在插件里改用一个公开的版本文件地址。

**默认分支不是 main**
Settings → General → Default branch 改成 `main`；本地已用 `git branch -m master main`。
