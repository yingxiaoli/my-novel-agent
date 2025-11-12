## Nebula Outline Workspace

AI chat体验，允许用户挑选/输入关键词，并通过 Mastra Agent 生成约 500 字的中文小说大纲。前端与 API 均基于同一个 Next.js App Router 工程，可直接部署到 Cloudflare Pages（Functions 提供后端能力）。

## 运行前置

- Node.js 18+
- npm 10+
- 可用的 LLM API Key（默认使用 `openai/gpt-4o-mini`）

## 安装依赖

```bash
npm install
```

## 环境变量

在 `.env.local`（本地）或 Cloudflare Secrets 中设置：

| 变量名 | 必需 | 说明 |
| --- | --- | --- |
| `OPENAI_API_KEY` | ✅ | 用于调用默认模型 `openai/gpt-4o-mini`（或你在 `MASTRA_OUTLINE_MODEL` 中配置的其他模型） |
| `MASTRA_OUTLINE_MODEL` | ⛔️ | 可选，覆盖默认模型字符串，示例：`moonshotai/kimi-k2-turbo-preview` |

> Cloudflare Pages/Workers 中的 `vars` 用于设置公开的字符串（如默认模型）。密钥请使用 `wrangler secret put ...`。

## 本地开发

```bash
npm run dev
```

打开 <http://localhost:3000> 体验界面。所有 API 路由（如 `/api/outline`）在本地会通过 Next.js 自带的 Node 运行时执行。

## Cloudflare 部署

Cloudflare Pages 的 Functions 负责编译后的前端与 API。我们使用 `@cloudflare/next-on-pages` 完成构建、`wrangler` 负责预览与部署。

### 1. 构建

```bash
npm run cf:build
```

该命令会在 `.cloudflare/` 目录生成可部署产物（包含 `_worker.js` 与静态资源）。

### 2. 本地 Cloudflare 预览

```bash
npm run cf:dev
```

`wrangler pages dev ./.cloudflare` 会模拟 Cloudflare 运行环境（启用 `nodejs_compat` 以支持 Mastra 所需的 Node API）。

### 3. 部署到 Cloudflare Pages

```bash
# 首次或更新 Secret
npx wrangler secret put OPENAI_API_KEY

# 可选：覆盖默认模型
npx wrangler secret put MASTRA_OUTLINE_MODEL

# 部署
npm run cf:deploy
```

脚本会先执行 `cf:build`，随后通过 `wrangler pages deploy` 将 `.cloudflare` 目录上传。部署成功后，前端页面与 `/api/outline` 均运行在 Cloudflare 的同一个 Pages 项目中。

### 4. Cloudflare Dashboard 设置

1. 新建 Pages 项目 → 选择 “Direct Upload” 模式。
2. 运行 `npm run cf:deploy` 输出的 `Project Name`/`Deployment ID` 会自动与该项目关联。
3. 在 Pages → Settings → Variables 中新增：
   - `OPENAI_API_KEY`（使用 “Add secret”）
   - 可选：`MASTRA_OUTLINE_MODEL`
4. 如果使用自定义域名，照常在 Pages 中绑定即可。

## 常用 npm script

| Script | 作用 |
| --- | --- |
| `npm run dev` | Next.js 本地开发 |
| `npm run lint` | ESLint 检查 |
| `npm run cf:build` | 生成 Cloudflare Pages 部署包 |
| `npm run cf:dev` | Cloudflare 本地预览 |
| `npm run cf:deploy` | 构建并部署到 Cloudflare Pages |

## 说明

- `wrangler.toml` 中已启用 `nodejs_compat`，确保 Mastra、OpenAI SDK 等 Node 依赖在 Cloudflare Functions 内可以使用。
- 如果需要切换模型供应商，只需调整 `MASTRA_OUTLINE_MODEL` 并在 Cloudflare Secrets 中提供对应的 API Key。
