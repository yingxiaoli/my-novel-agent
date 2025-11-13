import type { Agent } from "@mastra/core/agent";
import { z } from "zod";

import {
  buildOutlinePrompt,
  createOutlineAgent,
} from "./agents/outlineAgent";
import { parseKeywords } from "../../src/lib/keywords";

type Env = {
  OPENAI_API_KEY: string;
  MASTRA_OUTLINE_MODEL?: string;
  ALLOWED_ORIGIN?: string;
};

const requestSchema = z.object({
  keywords: z.array(z.string().min(1).max(50)).optional(),
  rawPrompt: z.string().optional(),
});

const corsHeaders = (origin: string) => ({
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "POST,OPTIONS",
  "Vary": "Origin",
});

const jsonResponse = (body: object, status: number, origin: string) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json;charset=UTF-8",
      ...corsHeaders(origin),
    },
  });

let cachedAgent: Agent | undefined;
let cachedModel: string | undefined;

const getAgent = (model?: string) => {
  const normalizedModel = model?.trim();

  if (!cachedAgent || normalizedModel !== cachedModel) {
    cachedAgent = createOutlineAgent(normalizedModel);
    cachedModel = normalizedModel;
  }

  return cachedAgent;
};

const ensureOpenAIKey = (env: Env) => {
  if (typeof process === "undefined") return;
  if (!env.OPENAI_API_KEY) return;

  if (!process.env.OPENAI_API_KEY) {
    process.env.OPENAI_API_KEY = env.OPENAI_API_KEY;
  }
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const allowOrigin = env.ALLOWED_ORIGIN ?? "*";

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(allowOrigin) });
    }

    if (request.method !== "POST") {
      return jsonResponse({ error: "Method Not Allowed" }, 405, allowOrigin);
    }

    if (!env.OPENAI_API_KEY) {
      return jsonResponse(
        { error: "Worker 未配置 OPENAI_API_KEY" },
        500,
        allowOrigin
      );
    }

    ensureOpenAIKey(env);

    try {
      const json = await request.json();
      const parsed = requestSchema.safeParse(json);

      if (!parsed.success) {
        return jsonResponse(
          { error: "无效的参数", details: parsed.error.flatten() },
          422,
          allowOrigin
        );
      }

      const keywords = parseKeywords(parsed.data.keywords, parsed.data.rawPrompt);

      if (!keywords.length) {
        return jsonResponse({ error: "请至少提供一个关键词" }, 400, allowOrigin);
      }

      const prompt = buildOutlinePrompt(keywords, parsed.data.rawPrompt);
      const agent = getAgent(env.MASTRA_OUTLINE_MODEL);
      const run = await agent.generate([
        {
          role: "user",
          content: prompt,
        },
      ]);

      const outline = (await run.text).trim();

      return jsonResponse({ outline, keywords }, 200, allowOrigin);
    } catch (error) {
      console.error("[outline-worker]", error);
      return jsonResponse(
        { error: "生成大纲失败，请稍后重试。" },
        500,
        allowOrigin
      );
    }
  },
};
