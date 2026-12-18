import { CommandError } from "./process.ts";
import { normalizeMessage } from "./prompt.ts";

interface Usage {
  cost?: { total?: number };
}

interface Event {
  type: string;
  message?: {
    role: string;
    content: { type: string; text?: string }[];
    usage?: Usage;
    stopReason?: string;
  };
  result?: { usage?: Usage };
}

export function parseGeneration(stdout: string): { message: string; cost?: number } {
  let message = "";
  let cost = 0;
  let hasCost = false;
  let missingCost = false;
  for (const line of stdout.split("\n")) {
    if (!line.trim()) continue;
    let event: Event;
    try {
      event = JSON.parse(line);
      if (!event || typeof event.type !== "string") throw new Error();
    } catch {
      throw new CommandError("pi returned an invalid JSON response.");
    }
    let usage: Usage | undefined;
    if (event.type === "message_end" && event.message?.role === "assistant") {
      const assistant = event.message;
      if (assistant.stopReason === "error" || assistant.stopReason === "aborted") {
        message = "";
      } else {
        message = normalizeMessage(
          assistant.content
            .filter((block) => block.type === "text")
            .map((block) => block.text)
            .join(""),
        );
      }
      usage = assistant.usage;
    } else if (event.type === "compaction_end" && event.result) {
      usage = event.result.usage;
    } else {
      continue;
    }
    const total = usage?.cost?.total;
    if (typeof total === "number" && Number.isFinite(total) && total >= 0) {
      cost += total;
      hasCost = true;
    } else {
      missingCost = true;
    }
  }
  if (!message) throw new CommandError("pi returned an empty commit message.");
  return { message, cost: hasCost && !missingCost ? cost : undefined };
}
