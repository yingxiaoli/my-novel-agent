"use client";

import { FormEvent, useMemo, useState } from "react";

import { parseKeywords } from "@/lib/keywords";

type Message = {
  id: number;
  role: "assistant" | "user";
  content: string;
  time: string;
};

type OutlineResponse = {
  outline?: string;
  keywords?: string[];
  runId?: string;
  error?: string;
};

const initialMessages: Message[] = [
  {
    id: 1,
    role: "assistant",
    content:
      "你好，我是 Nebula Stories。选择 3-5 个关键词，我会把它们扩展成一份约 500 字的章节式小说大纲。",
    time: "09:41",
  },
  {
    id: 2,
    role: "user",
    content: "关键词：流浪行星、失忆工程师、倒计时 72 小时",
    time: "09:42",
  },
  {
    id: 3,
    role: "assistant",
    content:
      "收到。接下来我会用 4 个段落描述开端、冲突、反转与结局，确保总字数在 500 字左右，并标注关键线索方便你继续创作。",
    time: "09:42",
  },
];

type QuickPrompt = {
  title: string;
  description: string;
  prompt: string;
  keywords: string[];
};

const quickPrompts: QuickPrompt[] = [
  {
    title: "赛博奇谈",
    description: "雨夜、老城区、机械神明",
    prompt: "关键词：雨夜、老城区、机械神明、追光少年",
    keywords: ["雨夜", "老城区", "机械神明", "追光少年"],
  },
  {
    title: "古风权谋",
    description: "册封礼、双生皇子、冰川密信",
    prompt: "关键词：册封礼、双生皇子、冰川密信、禁术师",
    keywords: ["册封礼", "双生皇子", "冰川密信", "禁术师"],
  },
  {
    title: "太空悬疑",
    description: "失联航船、星锚仪式、耳语虫洞",
    prompt: "关键词：失联航船、星锚仪式、耳语虫洞、有缺陷的先知",
    keywords: [
      "失联航船",
      "星锚仪式",
      "耳语虫洞",
      "有缺陷的先知",
    ],
  },
];

const formatNow = () =>
  new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const OUTLINE_ENDPOINT =
  process.env.NEXT_PUBLIC_OUTLINE_ENDPOINT ||
  "http://127.0.0.1:8787/outline";

export default function Home() {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);

  const statusCopy = useMemo(() => {
    if (isThinking) return "Nebula 正在调用 Mastra Agent 生成大纲...";
    return "准备生成 500 字大纲 · 上次更新 " + messages[messages.length - 1]?.time;
  }, [isThinking, messages]);

  const pushMessage = async (text: string, presetKeywords?: string[]) => {
    if (isThinking) return;
    const trimmed = text.trim();
    if (!trimmed) return;

    const keywords =
      presetKeywords?.filter(Boolean) && presetKeywords.length > 0
        ? presetKeywords
        : parseKeywords(trimmed);

    const now = formatNow();
    const userMessage: Message = {
      id: Date.now(),
      role: "user",
      content: trimmed,
      time: now,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");

    if (!keywords.length) {
      const warning: Message = {
        id: Date.now() + 1,
        role: "assistant",
        content: "请至少提供一个关键词，可以使用逗号或顿号分隔。",
        time: formatNow(),
      };
      setMessages((prev) => [...prev, warning]);
      return;
    }

    setIsThinking(true);

    try {
      const response = await fetch(OUTLINE_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          keywords,
          rawPrompt: trimmed,
        }),
      });

      const data = (await response.json()) as OutlineResponse;

      if (!response.ok || !data.outline) {
        throw new Error(data.error || "生成失败，请稍后再试。");
      }

      const reply: Message = {
        id: Date.now() + 2,
        role: "assistant",
        content: `${data.outline}\n\n—— 基于关键词：${(data.keywords || keywords).join(" / ")}`,
        time: formatNow(),
      };

      setMessages((prev) => [...prev, reply]);
    } catch (error) {
      const fallback: Message = {
        id: Date.now() + 3,
        role: "assistant",
        content:
          error instanceof Error
            ? `生成失败：${error.message}`
            : "生成失败，请稍后重试。",
        time: formatNow(),
      };
      setMessages((prev) => [...prev, fallback]);
    } finally {
      setIsThinking(false);
    }
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await pushMessage(input);
  };
  
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      pushMessage(input);
    }
  };
  return (
    <div className="min-h-screen bg-slate-50 py-12 text-slate-900">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 lg:flex-row">
        <section className="flex-1 rounded-[32px] border border-slate-200 bg-white p-8 shadow-[0_25px_80px_rgba(15,23,42,0.08)]">
          <header className="mb-8 flex flex-col gap-2">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              关键词编排 · Nebula 大纲工坊
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h1 className="text-3xl font-semibold text-slate-900">
                Keyword → Novel Outline
              </h1>
              <p className="text-sm text-slate-500">{statusCopy}</p>
            </div>
          </header>

          <div className="relative mb-6 max-h-[520px] overflow-hidden rounded-3xl border border-slate-100 bg-gradient-to-b from-white to-slate-50">
            <div className="custom-scroll h-[420px] overflow-y-auto px-6 py-8">
              <div className="space-y-6">
                {messages.map((message) => (
                  <MessageBubble key={message.id} message={message} />
                ))}
                {isThinking && (
                  <div className="flex items-center gap-3 text-sm text-slate-500">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-violet-500" />
                    正在生成 500 字小说大纲...
                  </div>
                )}
              </div>
            </div>
            <div className="border-t border-slate-100 bg-white px-6 py-4 text-xs text-slate-500">
              以上输出为示例，现在输入你的关键词或者选择右侧关键词样例，即可实时生成 500 字小说大纲
            </div>
          </div>

          <form
            onSubmit={onSubmit}
            className="rounded-3xl border border-slate-200 bg-white p-4 shadow-inner shadow-slate-200/60"
          >
            <label htmlFor="prompt" className="sr-only">
              Prompt
            </label>
            <div className="flex items-end gap-4">
              <textarea
                id="prompt"
                name="prompt"
                rows={2}
                value={input}
                onKeyPress={handleKeyPress}
                onChange={(event) => setInput(event.target.value)}
                placeholder="输入或选择 3-5 个关键词，例如：日落、潜水艇、误传的预言。"
                className="w-full resize-none rounded-2xl border border-transparent bg-slate-50 px-4 py-3 text-base text-slate-900 outline-none placeholder:text-slate-400 focus:border-violet-400/60 focus:bg-white"
              />
              <button
                type="submit"
                disabled={isThinking || !input.trim()}
                className="group inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-500 text-white transition hover:from-violet-400 hover:to-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  className="h-5 w-5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                >
                  <path d="M5 12h14" strokeLinecap="round" />
                  <path
                    d="m12 5 7 7-7 7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">
              <span>Shift + Enter 换行</span>
            </div>
          </form>
        </section>

        <aside className="w-full max-w-md rounded-[32px] border border-slate-200 bg-gradient-to-b from-white to-violet-50 p-8 shadow-[0_30px_80px_rgba(99,102,241,0.15)]">
          <div className="mb-7 space-y-2">
            <p className="text-sm uppercase tracking-[0.25em] text-violet-500/80">
              Keyword Picker
            </p>
            <h2 className="text-2xl font-semibold text-slate-900">
              选词即可生成 500 字大纲
            </h2>
            <p className="text-sm text-slate-500">
              点击任意组合，我会把关键词注入对话并输出结构化小说大纲。
            </p>
          </div>
          <div className="space-y-4">
            {quickPrompts.map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={() => pushMessage(item.prompt, item.keywords)}
                className="w-full rounded-2xl border border-slate-200 bg-white/80 p-5 text-left transition hover:border-violet-300 hover:bg-white"
              >
                <div className="mb-1 text-sm uppercase tracking-widest text-violet-500">
                  {item.title}
                </div>
                <p className="text-base font-medium text-slate-900">
                  {item.description}
                </p>
                <p className="mt-2 text-sm text-slate-500">{item.prompt}</p>
              </button>
            ))}
          </div>
          <div className="mt-8 rounded-2xl border border-violet-200 bg-white/80 p-5 text-sm text-slate-600">
            建议：选择 3-5 个关键词并加入情绪或时间限制，我就能保持 500 字篇幅并提供可扩写的章节结构。
          </div>
        </aside>
      </div>
    </div>
  );
}

type MessageBubbleProps = {
  message: Message;
};

function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === "user";

  return (
    <div
      className={`flex gap-3 text-sm leading-relaxed ${
        isUser ? "flex-row-reverse text-right" : ""
      }`}
    >
      <div
        className={`mt-1 h-10 w-10 rounded-2xl border text-xs font-semibold uppercase tracking-wide ${
          isUser
            ? "border-violet-200 bg-violet-100 text-violet-600"
            : "border-slate-200 bg-slate-100 text-slate-600"
        } flex items-center justify-center`}
      >
        {isUser ? "You" : "AI"}
      </div>
      <div
        className={`max-w-[80%] rounded-3xl border px-5 py-4 shadow-md ${
          isUser
            ? "ml-auto border-violet-200 bg-violet-50 text-slate-900"
            : "border-slate-200 bg-white text-slate-800"
        }`}
      >
        <p className="whitespace-pre-line">{message.content}</p>
        <span className="mt-3 block text-xs text-slate-400">{message.time}</span>
      </div>
    </div>
  );
}
