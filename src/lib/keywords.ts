const SPLIT_PATTERN = /[、，,；;｜|/\\·\s]+/g;

export const MAX_KEYWORDS = 8;

const sanitizeKeyword = (value: string) =>
  value.replace(/关键词[:：]/gi, " ").trim();

export const parseKeywords = (
  seed?: string[] | string,
  fallback?: string,
  limit = MAX_KEYWORDS
) => {
  const base: string[] = [];

  if (Array.isArray(seed)) {
    base.push(...seed);
  } else if (typeof seed === "string") {
    base.push(seed);
  }

  if (fallback) {
    base.push(fallback);
  }

  const tokens = base
    .filter(Boolean)
    .flatMap((entry) =>
      sanitizeKeyword(entry)
        .split(SPLIT_PATTERN)
        .map((token) => token.trim())
    )
    .filter(Boolean);

  const deduped = Array.from(new Set(tokens));
  return deduped.slice(0, limit);
};
