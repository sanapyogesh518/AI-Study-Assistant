import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, ThinkingLevel, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = "gemini-4-hydrogen";
const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error(
      "GEMINI_API_KEY is not configured. Please add a valid Gemini API key in Settings > Secrets."
    ) as Error & { statusCode?: number };
    err.statusCode = 500;
    throw err;
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function getErrorStatus(error: unknown): number {
  if (typeof error === "object" && error !== null) {
    const candidate = error as { status?: number; statusCode?: number; code?: number };
    if (typeof candidate.statusCode === "number") return candidate.statusCode;
    if (typeof candidate.status === "number") return candidate.status;
    if (typeof candidate.code === "number" && candidate.code >= 400 && candidate.code < 600) {
      return candidate.code;
    }
  }
  return 500;
}

function formatApiError(error: unknown): { status: number; message: string } {
  const rawMessage = error instanceof Error ? error.message : String(error);
  const status = getErrorStatus(error);

  if (
    rawMessage.includes("API_KEY_INVALID") ||
    rawMessage.includes("PERMISSION_DENIED") ||
    status === 403
  ) {
    return {
      status: 403,
      message:
        "The Gemini API rejected the request due to an invalid or unauthorized API key. Please check your API key in Settings > Secrets.",
    };
  }

  if (rawMessage.includes("RESOURCE_EXHAUSTED") || status === 429) {
    return {
      status: 429,
      message:
        "Gemini API rate limit reached. Please wait a moment and try again, or verify your quota in Settings > Secrets.",
    };
  }

  if (rawMessage.includes("GEMINI_API_KEY is not configured")) {
    return {
      status: 500,
      message: rawMessage,
    };
  }

  if (status === 400) {
    return {
      status: 400,
      message: "The request could not be processed. Please review your input and try again.",
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message:
      rawMessage ||
      "Unable to generate an AI response right now. Please check your connection and try again.",
  };
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let attempt = 0;
  let lastError: unknown;

  while (attempt <= maxRetries) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const status = getErrorStatus(error);
      const isRetryable = status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
      if (!isRetryable || attempt === maxRetries) {
        throw error;
      }
      const delayMs = 600 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      attempt += 1;
    }
  }

  throw lastError;
}

function parseJsonSafe<T>(rawText: string | undefined, fallbackError: string): T {
  const cleaned = (rawText ?? "")
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  if (!cleaned) {
    throw new Error(fallbackError);
  }
  return JSON.parse(cleaned) as T;
}

const app = express();
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ ok: true, model: MODEL_NAME });
});

// 1. Notes Summarizer
app.post("/api/summarize", async (req: Request, res: Response) => {
  try {
    const notes = typeof req.body?.notes === "string" ? req.body.notes.trim() : "";
    const style =
      req.body?.style === "detailed" || req.body?.style === "bullets" ? req.body.style : "concise";

    if (notes.length < 20) {
      res.status(400).json({
        error: "Please enter at least 20 characters of study notes to generate a meaningful summary.",
      });
      return;
    }

    if (notes.length > 25000) {
      res.status(400).json({
        error: "Study notes exceed the 25,000-character limit. Please shorten your excerpt and try again.",
      });
      return;
    }

    const styleGuidance =
      style === "detailed"
        ? "Provide a comprehensive academic summary with 6 to 8 thorough key takeaways and rich definitions."
        : style === "bullets"
          ? "Keep the executive summary ultra-tight (1-2 sentences) and focus heavily on 6 crisp, exam-ready bullet takeaways."
          : "Provide a concise, high-clarity summary (2-3 sentences) with 4 to 5 essential takeaways.";

    const ai = getGeminiClient();
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Summarize the following study notes accurately without inventing facts that are not supported by the material:\n\n${notes}`,
        config: {
          systemInstruction: `You are an expert academic study assistant. ${styleGuidance} Always write clear, natural English suitable for students preparing for exams.`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: "A concise, descriptive academic title for these notes.",
              },
              executiveSummary: {
                type: Type.STRING,
                description: "A clear paragraph summarizing the main thesis and core substance of the notes.",
              },
              keyTakeaways: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Ordered list of the most important concepts, facts, or relationships to remember.",
              },
              keyTerms: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    term: { type: Type.STRING },
                    definition: { type: Type.STRING },
                  },
                  required: ["term", "definition"],
                },
                description: "3 to 6 essential vocabulary terms or concepts defined clearly.",
              },
              studyTip: {
                type: Type.STRING,
                description: "One practical active-recall or revision tip tailored specifically to these notes.",
              },
            },
            required: ["title", "executiveSummary", "keyTakeaways", "keyTerms", "studyTip"],
          },
        },
      })
    );

    const parsed = parseJsonSafe<{
      title: string;
      executiveSummary: string;
      keyTakeaways: string[];
      keyTerms: Array<{ term: string; definition: string }>;
      studyTip: string;
    }>(response.text, "The AI returned an empty summary. Please try again.");

    res.json({
      ...parsed,
      originalWordCount: notes.split(/\s+/).filter(Boolean).length,
    });
  } catch (error) {
    const formatted = formatApiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 2. MCQ Generator (Exact 5 MCQs with 4 options, correct answer, explanation)
app.post("/api/mcq", async (req: Request, res: Response) => {
  try {
    const topic = typeof req.body?.topic === "string" ? req.body.topic.trim() : "";
    const difficulty =
      req.body?.difficulty === "foundational" || req.body?.difficulty === "advanced"
        ? req.body.difficulty
        : "intermediate";

    if (topic.length < 2) {
      res.status(400).json({
        error: "Please enter a valid academic topic (at least 2 characters).",
      });
      return;
    }

    if (topic.length > 300) {
      res.status(400).json({
        error: "Topic is too long. Please keep it under 300 characters.",
      });
      return;
    }

    const ai = getGeminiClient();
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Generate exactly 5 high-quality multiple-choice questions on the topic: "${topic}" at a ${difficulty} academic level.`,
        config: {
          systemInstruction:
            "You are an experienced university examiner. Create exactly 5 distinct, factually accurate multiple-choice questions. Every question must have exactly 4 plausible, non-overlapping options (do NOT prefix options with 'A.', 'B.', etc. — just the option text), an exact 0-based correctIndex (0, 1, 2, or 3), and a clear educational explanation describing why the correct answer is right.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              topicTitle: {
                type: Type.STRING,
                description: "Clean formatted topic heading.",
              },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    options: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: "Exactly 4 answer choices without letter prefixes.",
                    },
                    correctIndex: {
                      type: Type.INTEGER,
                      description: "Zero-based index (0, 1, 2, or 3) of the single correct option.",
                    },
                    explanation: {
                      type: Type.STRING,
                      description: "Concise, clear explanation of why the correct option is right.",
                    },
                  },
                  required: ["question", "options", "correctIndex", "explanation"],
                },
              },
            },
            required: ["topicTitle", "questions"],
          },
        },
      })
    );

    const parsed = parseJsonSafe<{
      topicTitle: string;
      questions: Array<{
        question: string;
        options: string[];
        correctIndex: number;
        explanation: string;
      }>;
    }>(response.text, "The AI returned an empty MCQ set. Please try again.");

    const normalizedQuestions = (parsed.questions ?? []).slice(0, 5).map((q) => {
      const options = Array.isArray(q.options) ? q.options.slice(0, 4) : [];
      const safeIndex =
        typeof q.correctIndex === "number" && q.correctIndex >= 0 && q.correctIndex < options.length
          ? q.correctIndex
          : 0;
      return {
        question: q.question,
        options,
        correctIndex: safeIndex,
        explanation: q.explanation,
      };
    });

    if (normalizedQuestions.length === 0) {
      res.status(502).json({ error: "Could not generate valid questions for this topic. Please try again." });
      return;
    }

    res.json({
      topicTitle: parsed.topicTitle || topic,
      difficulty,
      questions: normalizedQuestions,
    });
  } catch (error) {
    const formatted = formatApiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 3. Concept Explainer
app.post("/api/explain", async (req: Request, res: Response) => {
  try {
    const topic = typeof req.body?.topic === "string" ? req.body.topic.trim() : "";
    const level =
      req.body?.level === "simple" || req.body?.level === "deep" ? req.body.level : "standard";
    const subjectContext =
      typeof req.body?.subjectContext === "string" ? req.body.subjectContext.trim() : "";

    if (topic.length < 2) {
      res.status(400).json({
        error: "Please enter a concept or topic you want explained.",
      });
      return;
    }

    if (topic.length > 300) {
      res.status(400).json({
        error: "Concept prompt is too long. Please keep it under 300 characters.",
      });
      return;
    }

    const levelInstruction =
      level === "simple"
        ? "Explain like I am learning this for the first time using plain everyday English, avoiding unnecessary jargon."
        : level === "deep"
          ? "Explain clearly in accessible English while also covering the underlying formal mechanisms and academic precision expected in university coursework."
          : "Explain in clear, approachable English ideal for high school or undergraduate students, balancing clarity with accurate terminology.";

    const contextClause = subjectContext ? ` Focus specifically within the context of ${subjectContext}.` : "";

    const ai = getGeminiClient();
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Explain the academic concept "${topic}" in simple English with clear real-world examples.${contextClause}`,
        config: {
          systemInstruction: `You are a gifted educator known for turning difficult academic concepts into crystal-clear explanations. ${levelInstruction}`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              conceptName: { type: Type.STRING },
              oneLineDefinition: {
                type: Type.STRING,
                description: "A single crisp sentence capturing the core idea.",
              },
              plainEnglishExplanation: {
                type: Type.STRING,
                description: "A clear, friendly 2-paragraph explanation in simple English.",
              },
              stepByStepBreakdown: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    stepTitle: { type: Type.STRING },
                    detail: { type: Type.STRING },
                  },
                  required: ["stepTitle", "detail"],
                },
                description: "3 to 4 logical building blocks showing how the concept works.",
              },
              examples: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    scenario: { type: Type.STRING },
                  },
                  required: ["title", "scenario"],
                },
                description: "2 to 3 concrete, relatable real-world or academic examples.",
              },
              commonMisconception: {
                type: Type.OBJECT,
                properties: {
                  myth: { type: Type.STRING },
                  reality: { type: Type.STRING },
                },
                required: ["myth", "reality"],
              },
              quickCheck: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  answer: { type: Type.STRING },
                },
                required: ["question", "answer"],
              },
            },
            required: [
              "conceptName",
              "oneLineDefinition",
              "plainEnglishExplanation",
              "stepByStepBreakdown",
              "examples",
              "commonMisconception",
              "quickCheck",
            ],
          },
        },
      })
    );

    const parsed = parseJsonSafe<Record<string, unknown>>(
      response.text,
      "The AI returned an empty explanation. Please try again."
    );

    res.json({
      ...parsed,
      level,
    });
  } catch (error) {
    const formatted = formatApiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 4. AI Study Chat
app.post("/api/chat", async (req: Request, res: Response) => {
  try {
    const rawMessages: unknown[] = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const subjectFocus =
      typeof req.body?.subjectFocus === "string" ? req.body.subjectFocus.trim() : "";

    const validMessages: Array<{ role: "user" | "model"; text: string }> = rawMessages
      .filter(
        (m: unknown): m is { role: "user" | "model"; text: string } =>
          typeof m === "object" &&
          m !== null &&
          ((m as { role?: unknown }).role === "user" || (m as { role?: unknown }).role === "model") &&
          typeof (m as { text?: unknown }).text === "string" &&
          (m as { text: string }).text.trim().length > 0
      )
      .slice(-20);

    if (validMessages.length === 0 || validMessages[validMessages.length - 1].role !== "user") {
      res.status(400).json({ error: "Please enter a question to ask the AI Study Assistant." });
      return;
    }

    const ai = getGeminiClient();
    const contents = validMessages.map((m) => ({
      role: m.role,
      parts: [{ text: m.text.trim() }],
    }));

    const focusNote = subjectFocus
      ? ` The student has selected "${subjectFocus}" as their current study subject focus.`
      : "";

    const response = await withRetry(() =>
      ai.models.generateContent({
        model: MODEL_NAME,
        contents,
        config: {
          systemInstruction: `You are AI Study Assistant, a patient, accurate, and encouraging academic tutor. Answer educational questions clearly with structured explanations, worked steps when solving math/science problems, and concise examples. Use clean Markdown formatting (headings, bold key terms, bullet lists, and code blocks when relevant). Keep responses well-paced and easy to study from.${focusNote}`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      })
    );

    const reply = response.text?.trim();
    if (!reply) {
      res.status(502).json({ error: "The AI returned an empty reply. Please try asking again." });
      return;
    }

    res.json({ reply });
  } catch (error) {
    const formatted = formatApiError(error);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AI Study Assistant server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
