import type {
  ExplainLevel,
  ExplanationResult,
  McqDifficulty,
  McqResult,
  SummaryResult,
  SummaryStyle,
} from "../types";

async function postJson<TResponse>(url: string, body: unknown): Promise<TResponse> {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new Error("The server returned an unexpected response. Please try again.");
  }

  if (!response.ok) {
    const serverError =
      typeof data === "object" && data !== null && "error" in data && typeof (data as { error?: unknown }).error === "string"
        ? (data as { error: string }).error
        : `Request failed with status ${response.status}. Please try again.`;
    throw new Error(serverError);
  }

  return data as TResponse;
}

export function summarizeNotes(notes: string, style: SummaryStyle): Promise<SummaryResult> {
  return postJson<SummaryResult>("/api/summarize", { notes, style });
}

export function generateMcqs(topic: string, difficulty: McqDifficulty): Promise<McqResult> {
  return postJson<McqResult>("/api/mcq", { topic, difficulty });
}

export function explainConcept(
  topic: string,
  level: ExplainLevel,
  subjectContext: string
): Promise<ExplanationResult> {
  return postJson<ExplanationResult>("/api/explain", { topic, level, subjectContext });
}

export function sendStudyChat(
  messages: Array<{ role: "user" | "model"; text: string }>,
  subjectFocus: string
): Promise<{ reply: string }> {
  return postJson<{ reply: string }>("/api/chat", { messages, subjectFocus });
}
