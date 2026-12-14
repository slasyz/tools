export const THINKING_LEVEL = "minimal";

export const MODELS = [
  "opencode-go/claude-haiku-5-5",
  "opencode-go/gpt-6-luna",
  "opencode-go/deepseek-v4.1-flash",
  "opencode-go/gpt-5.6-luna",
  "opencode-go/glm-5.3-flash",
  "opencode-go/qwen3.8-flash",
  "opencode/gemini-3.8-flash",
  "openrouter/google/gemini-3.8-flash",
  "openrouter/inception/mercury-3",
  "opencode-go/kimi-k2.7-code",
  "opencode-go/hy3",
  "openai-codex/gpt-6-luna",
  "openai-codex/gpt-6.1-sol",
  "openai-codex/gpt-6.1-terra",
  "opencode-go/minimax-m3.1-flash",
  "openrouter/anthropic/claude-haiku-4.5",
  "openrouter/openai/gpt-oss-120b",
] as const;

export const BENCHMARK_MODELS = [
  "opencode-go/claude-haiku-5-5",
  "opencode-go/gpt-6-luna",
  "openai-codex/gpt-6-luna",
  "opencode-go/qwen3.8-flash",
  "opencode-go/deepseek-v4.1-flash",
  "opencode-go/glm-5.3-flash",
  "opencode-go/minimax-m3.1-flash",
  "opencode/gemini-3.8-flash",
] as const satisfies readonly (typeof MODELS)[number][];

export const INSTRUCTIONS =
  "Generate a Git commit message from the supplied diff. Output only the commit message, without surrounding quotes, Markdown fences, commentary, or surrounding whitespace. Start with a short, tidy subject line: use imperative mood, describe the actual change, keep it under 100 characters, start with a capital letter, and do not end with a period. When useful, add a blank line followed by a concise body explaining the changes or their purpose; bullet points are allowed in the body. A subject alone is fine for simple changes. Use the recent commit subjects only as style context; do not copy them unless they accurately describe this diff. If there are several unrelated changes in this commit, describe them all.";

// Match the reference script: keep filenames and code, without hunk positions or hashes.
export function compactDiff(diff: string): string {
  const lines: string[] = [];
  let inHunk = false;
  for (const line of diff.split(/\r?\n/)) {
    if (line.startsWith("diff --git ")) {
      inHunk = false;
      lines.push(line.slice("diff --git ".length));
    } else if (line.startsWith("@@")) {
      inHunk = true;
    } else if (inHunk && /^[ +-]/.test(line)) {
      lines.push(line);
    }
  }
  return lines.join("\n");
}

export function makePrompt(recentSubjects: string, diff: string): string {
  return `${INSTRUCTIONS}\n\nRecent commit subjects (style context):\n${recentSubjects.trimEnd()}\n\nSelected Git diff:\n${compactDiff(diff)}\n`;
}

export function firstSubject(text: string): string {
  return (
    text
      .split(/\r?\n/)
      .find((line) => line.trim().length > 0)
      ?.trim() ?? ""
  );
}

export function normalizeMessage(text: string): string {
  return text.replaceAll("\r\n", "\n").trim();
}
