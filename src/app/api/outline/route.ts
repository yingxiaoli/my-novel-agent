import { NextResponse } from "next/server";
import { z } from "zod";

import {
  buildOutlinePrompt,
  outlineAgent,
} from "@/lib/agents/outlineAgent";
import { parseKeywords } from "@/lib/keywords";

export const runtime = "edge";

const requestSchema = z.object({
  keywords: z.array(z.string().min(1).max(50)).optional(),
  rawPrompt: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const payload = requestSchema.parse(json);

    const keywords = parseKeywords(payload.keywords, payload.rawPrompt);

    if (!keywords.length) {
      return NextResponse.json(
        { error: "请至少提供一个关键词" },
        { status: 400 }
      );
    }

    const prompt = buildOutlinePrompt(keywords, payload.rawPrompt);
    const run = await outlineAgent.generate([
      {
        role: "user",
        content: prompt,
      },
    ]);

    const outline = (await run.text).trim();

    return NextResponse.json({
      outline,
      keywords,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "无效的参数", details: error.flatten() },
        { status: 422 }
      );
    }

    console.error("[outline-agent]", error);
    return NextResponse.json(
      { error: "生成大纲失败，请稍后重试。" },
      { status: 500 }
    );
  }
}
