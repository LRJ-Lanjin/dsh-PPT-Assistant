# 安全策略

## 报告问题

请不要公开开 Issue。用 GitHub 的 **Security → Report a vulnerability** 私下报告，或邮件联系维护者。

请附：影响版本、复现步骤、可能的后果。收到后 72 小时内回复。

## 范围

- 插件代码（`ppt-companion/`、`ppt-preset/`）
- 本地 HTTP 接口（`/api/ppt-companion/*`）
- 上传与文件读取的路径处理

## 不在范围

- 模型输出内容的准确性（属于产品能力）
- 用户自行修改过的代码
- 依赖库自身的漏洞（请报给上游，同时告知我们）

## 数据说明

所有记忆、偏好、生成文件都存在本机 `$DSH_HOME/data/ppt-companion/`，插件不会上传任何用户数据；检查更新只会请求你配置的 GitHub Release 地址。
