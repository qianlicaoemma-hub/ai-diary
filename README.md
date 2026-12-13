# 日常 — 公开体验版（Vercel）

面向简历展示的自然语言日记。紫色界面、五天虚构产品经理 Demo、自己的空白记录；访客无需登录，记录保存在各自浏览器。

## 运行

Node.js 22+，`npm ci`，`npm run dev`。验证：`npm run check && npm test && npm run build`。

## 部署

Next.js App Router，部署到 Vercel。生产环境配置：
- `AI_API_KEY`：独立公开版 DeepSeek 密钥（Secret）
- `AI_SESSION_SECRET`：随机签名密钥（Secret）
- Upstash Redis Free：`KV_REST_API_URL` 和 `KV_REST_API_TOKEN`，或 `UPSTASH_REDIS_REST_URL` 和 `UPSTASH_REDIS_REST_TOKEN`

Redis 仅存两天自动过期的匿名额度计数，不存日记或明文 IP；Lua 原子操作保证每日每浏览器 5 次、网络 20 次、全站 100 次。Redis 不可用时停止 AI 请求，不绕过限额。AI 请求只发送用户同意整理的当天内容。所有密钥仅在服务端使用。

原 chatgpt.site 站点独立保留。本项目不包含私人站信息。不同域名的浏览器记录不自动互通，可通过界面导出/导入迁移。
