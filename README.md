## Nebula Outline Workspace

Nebula Outline 现在拆分成“纯前端 UI”与“独立 Agent Worker”两部分构建：

- **前端**：Next.js App Router 项目，负责关键词输入和聊天体验，可部署到任意静态/SSR 平台（示例脚本继续面向 Cloudflare Pages）。
- **后端**：Cloudflare Worker 托管的 Mastra Agent，仅暴露一个 `/outline` 接口，负责调用 LLM 并返回 ~500 字小说大纲。
- 两者通过 `NEXT_PUBLIC_OUTLINE_ENDPOINT` 变量解耦，前端只需请求 Worker URL。

---

## 环境变量

### 前端 (`.env.local` / 部署平台的公开变量)

| 变量名 | 必需 | 说明 |
| --- | --- | --- |
| `NEXT_PUBLIC_OUTLINE_ENDPOINT` | ✅ | Worker 完整 URL（本地默认 `http://127.0.0.1:8787/outline`，线上填 Workers 自定义域名或 `*.workers.dev`）。 |

> ⚠️ `NEXT_PUBLIC_*` 变量会被打包到前端，可公开。

### Worker (`worker/wrangler.toml` + `wrangler secret`)

| 变量名 | 类型 | 必需 | 说明 |
| --- | --- | --- | --- |
| `OPENAI_API_KEY` | Secret | ✅ | 调用默认模型所需的 API Key。 |
| `MASTRA_OUTLINE_MODEL` | Var/Secret | ⛔️ | 可覆盖默认模型字符串，示例：`moonshotai/kimi-k2-turbo-preview`。 |
| `ALLOWED_ORIGIN` | Var | ⛔️ | CORS 允许的 Origin，默认 `*`，部署后可设置为前端站点域名。 |

> 使用 `npx wrangler secret put OPENAI_API_KEY --config worker/wrangler.toml` 设置密钥，公开字符串可直接写入 `worker/wrangler.toml` 的 `[vars]` 区块或 Dashboard。

---

## 本地开发

1. **启动 Worker**
   ```bash
   npm run worker:dev
   ```
   Wrangler 默认监听 `http://127.0.0.1:8787/outline`，并读取来自 `worker/wrangler.toml` + 本地 `wrangler secret` 的变量。

2. **配置前端变量**
   ```bash
   echo "NEXT_PUBLIC_OUTLINE_ENDPOINT=http://127.0.0.1:8787/outline" > .env.local
   ```

3. **启动前端**
   ```bash
   npm run dev
   ```
   访问 <http://localhost:3000>，所有提纲请求都会直接命中本地 Worker。

---

## 构建与部署

### 前端（Cloudflare Pages 示例）

1. 构建产物：
   ```bash
   npm run cf:build
   ```
2. 本地 Pages 预览：
   ```bash
   npm run cf:dev
   ```
3. 部署到 Cloudflare Pages：
   ```bash
   npm run cf:deploy
   ```
4. 在 Pages ▶️ Settings ▶️ Variables 中设置 `NEXT_PUBLIC_OUTLINE_ENDPOINT`，值为 Worker 的公网地址（例如 `https://nebula-worker.workers.dev/outline`）。

### Worker（Cloudflare Worker）

1. 写入 Secrets / Vars：
   ```bash
   npx wrangler secret put OPENAI_API_KEY --config worker/wrangler.toml
   # 可选：覆盖模型
   npx wrangler secret put MASTRA_OUTLINE_MODEL --config worker/wrangler.toml
   # 可选：限制跨域
   npx wrangler secret put ALLOWED_ORIGIN --config worker/wrangler.toml
   ```
2. 本地调试：
   ```bash
   npm run worker:dev
   ```
3. 部署：
   ```bash
   npm run worker:deploy
   ```

部署完成后，Worker 会暴露 `POST /outline`（支持 `OPTIONS` 预检），前端无需再次发布即可切换到新的 Worker Endpoint。

---

## 常用 npm script

| Script | 作用 |
| --- | --- |
| `npm run dev` | 前端本地开发（需要已启动的 Worker）。 |
| `npm run lint` | ESLint 检查。 |
| `npm run build` | 前端 `next build`。 |
| `npm run cf:*` | 仍用于 Cloudflare Pages 构建/预览/部署前端静态资源。 |
| `npm run worker:dev` | 使用 `wrangler dev` 运行 Agent Worker。 |
| `npm run worker:deploy` | 将 Worker 发布到 Cloudflare。 |

---

## 说明

- Worker 运行在 `nodejs_compat` 模式，可完整复用 Mastra Agent、`parseKeywords` 与 `buildOutlinePrompt` 等逻辑。
- 所有 UI 侧的关键词解析仍在浏览器执行，但最终请求由 Worker 统一处理，便于扩缩容或迁移到其他平台。
- 如果需要切换到不同模型或 LLM 服务，只需在 Worker 端调整 `MASTRA_OUTLINE_MODEL` 并提供对应的 API Key。
