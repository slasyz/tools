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

export const INSTRUCTIONS = [
  "Generate a Git commit message from the supplied diff. Output only the message in plain text.",
  "Start with a capitalized imperative subject under 72 characters and no final period.",
  "Add a blank line, then a body of one or two short sentences. Summarize the main changes and why they matter if clear from the diff. Skip implementation details and do not repeat the subject.",
  "Wrap the body at about 72 characters. No bullets, headings, or trailers such as Co-authored-by.",
  "Use recent commit subjects only for style.",
].join(" ");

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
