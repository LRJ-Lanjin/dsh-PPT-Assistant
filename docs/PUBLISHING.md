# 发布到 GitHub

面向仓库维护者。整个流程一次性做完，之后每次发版只需重复第 5 步。

## 0. 先确认

- 版本号在 `ppt-companion/lib/version.js`（`APP_VERSION`）和 `ppt-companion/package.json` 两处，必须一致。
- 语义版本：小功能升次版本（0.4.0 → 0.5.0），修 bug 升修订号（0.4.0 → 0.4.1），稳定后 1.0.0。
- 发布包不含 `node_modules/`、`PPT成品/`、`release/`。

## 1. 建空仓库

GitHub 上新建仓库（例如 `dsh-PPT-Assistant`），**不要**勾选自动生成 README / .gitignore / License——本地已经有了。

## 2. 填好更新源

打开 `ppt-companion/lib/version.js`，把 `UPDATE_SOURCE` 改成仓库地址：

```js
export const UPDATE_SOURCE = 'https://github.com/<owner>/dsh-PPT-Assistant'
```

检查更新会自动把它换成 `https://api.github.com/repos/<owner>/dsh-PPT-Assistant/releases/latest`。
这一步必须在打 tag 之前提交，否则已发布版本查不到更新。

## 3. 推送源码

```bash
cd /root/projects/插件
git add -A
git commit -m "chore: set update source"
git remote add origin https://github.com/<owner>/dsh-PPT-Assistant.git
git push -u origin main
```

## 4. 打 tag

```bash
git tag -a v0.4.0 -m "dsh-PPT Assistant v0.4.0"
git push origin v0.4.0
```

tag 必须和 `APP_VERSION` 一致（`v0.4.0` ↔ `0.4.0`），检查更新靠它比对。

## 5. 建 Release（每次发版都做）

1. 仓库右侧 **Releases → Draft a new release**。
2. Tag 选 `v0.4.0`（或新建）。
3. 标题：`dsh-PPT Assistant v0.4.0`。
4. 描述：粘贴 `RELEASE_NOTES_v0.4.0.md` 的内容。
5. 附件：上传 `release/dsh-ppt-assistant-0.4.0.zip`。
6. 点 **Publish release**。

完成后仓库首页会自动出现这个版本；`/releases/latest` 永远指向最新一版。

## 6. 构建发布包

```bash
cd /root/projects/插件
zip -r release/dsh-ppt-assistant-<版本>.zip ppt-companion ppt-preset README.md LICENSE \
  -x "*/node_modules/*" -x "*/PPT成品/*" -x "*/release/*"
sha256sum release/dsh-ppt-assistant-<版本>.zip
```

把 sha256 写进 Release 说明的「校验」一节。

## 7. 验证

1. 装好后打开 设置 → dsh-PPT Assistant → 检查更新 → 应显示「已是最新（V0.4.0）」。
2. 发一个测试版（如 `v0.4.1`）再查一次，应显示「可更新到 V0.4.1」并能展开更新内容。
3. 测试完可把测试 Release 删除或转为预发布。

## 上传与不上传

| 内容 | 上传方式 |
| --- | --- |
| 源码（`ppt-companion/`、`ppt-preset/`、文档、截图） | `git push` |
| `release/*.zip` | Release 附件（不进 git） |
| `node_modules/`、`PPT成品/`、`*.log` | 不上传（已在 .gitignore） |
| `preview/*.png` | 随源码上传，README 引用 |

## 常见坑

- tag 与 `APP_VERSION` 不一致 → 检查更新永远显示「已是最新」。
- `UPDATE_SOURCE` 在 tag 之后才提交 → 已发布版本读不到更新。
- 忘记 `npm install` → 插件启用时报 `pptxgenjs` 找不到。
- 本机已有旧插件目录 → 先在插件管理里移除，再装新目录，数据目录不会丢。
