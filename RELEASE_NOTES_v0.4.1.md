# dsh-PPT-Assistant v0.4.1

修 bug 版本，重点把「检查更新」补完整。

## 修复

- **三段版本号比较**：之前只比较主、次版本，`0.4.0` 与 `0.4.1` 被当成同一个版本，修订号更新永远检测不到。现在按 `主.次.修订` 三段比较。
- 仓库**还没有发布任何 Release** 时，提示「仓库还没有发布版本」，不再是含糊的 404。
- GitHub 接口**限流**时提示「过几分钟再试」，而不是直接报错。
- 更新结果补充**发布时间、附件名与大小**，下载优先指向 Release 里真正的 `.zip` 附件。
- 预发布（pre-release）会单独标注。
- 更新内容默认折叠，点开可看完整说明。

## 其它

- 版本号提升到 `0.4.1`（`lib/version.js`、`package.json`、界面显示三处同步）。
- README 增加「写在前面」，讲了这个插件的由来。

## 安装

1. 下载下方 **Assets** 里的 `dsh-PPT-Assistant-0.4.1.zip` 并解压（得到 `ppt-companion/` 与 `ppt-preset/`），或直接 clone 本仓库。
2. `cd ppt-companion && npm install`。
3. DSH → 设置 → 插件管理 → 添加插件 → 选择 `ppt-companion/` 目录 → 启用。
4. （可选）同样方式安装 `ppt-preset/`。
5. 打开 **设置 → dsh-PPT-Assistant** 完成初始设置。

## 环境

- DSH `0.2.3-alpha.2` 及以上 Web profile
- Node.js >= 22

## 校验

```
SHA-256  02e7f245b58ccef730da9b2d5fe4964eb228a95cba63ee3f538b084259ebfe77
大小     89204 字节（解压得到 `ppt-companion/`、`ppt-preset/`、README、LICENSE、NOTICE）
```
