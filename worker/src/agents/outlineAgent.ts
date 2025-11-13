import { Agent } from "@mastra/core/agent";

const globalForAgent = globalThis as typeof globalThis & {
  nebulaOutlineAgent?: Agent;
};

const outlineInstructions = `
你是 Nebula Stories，是一名擅长把零散关键词转化成完整故事框架的小说策划编辑。

写作要求：
- 语言使用中文，并保持约 500 字（允许上下浮动 10%）。
- 参考用户提供的关键词，不要遗漏关键意象与人物关系。
- 采用「四幕式」结构：引子 / 冲突 / 反转 / 收束，每幕 2-3 句，精确描述场景、人物动机与悬念。
- 追加一个「延展线索」段落，提示可继续创作的细节或支线。
- 若关键词不足以支撑剧情，请合理延展但务必显式点出新增设定。

输出格式示例：
标题：...
关键词回显：...
篇章：
1. 【引子】...
2. 【冲突】...
3. 【反转】...
4. 【收束】...
延展线索：...
篇幅控制：预计 xxx 字
`.trim();

const FALLBACK_MODEL = "openai/gpt-4o-mini";

const resolveModel = (override?: string) =>
  override?.trim() ||
  process.env.MASTRA_OUTLINE_MODEL?.trim() ||
  FALLBACK_MODEL;

export const createOutlineAgent = (modelOverride?: string) =>
  new Agent({
    name: "nebula-outline-agent",
    description: "Generate ~500字的中文小说大纲",
    instructions: outlineInstructions,
    model: resolveModel(modelOverride),
    maxRetries: 1,
  });

export const outlineAgent =
  globalForAgent.nebulaOutlineAgent ?? createOutlineAgent();

if (process.env.NODE_ENV !== "production") {
  globalForAgent.nebulaOutlineAgent = outlineAgent;
}

export const buildOutlinePrompt = (keywords: string[], extra?: string) => {
  const keywordLine = keywords.join(" / ");
  const extras = extra?.trim();
  const supplement = extras ? `额外背景：${extras}` : "";

  return [
    `请基于这些关键词生成一份 500 字左右的中文小说大纲。`,
    `关键词：${keywordLine}`,
    supplement,
    `在大纲中精确地给出每个章节应呈现的情绪、地点或关键物件，让人可以据此继续写作。`,
  ]
    .filter(Boolean)
    .join("\n\n");
};
