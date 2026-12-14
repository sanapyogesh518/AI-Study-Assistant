import { useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy, Loader2, MessageSquare, RotateCcw, Send } from "lucide-react";
import { sendStudyChat } from "../api/studyApi";
import type { ChatMessage } from "../types";
import { ErrorBanner } from "./ErrorBanner";

interface StudyChatProps {
  messages: ChatMessage[];
  onUpdateMessages: (updater: (prev: ChatMessage[]) => ChatMessage[]) => void;
  prefilledPrompt: string | null;
  onConsumePrefilledPrompt: () => void;
  onQuestionSent: (questionText: string) => void;
}

const SUBJECT_OPTIONS = [
  "General Study",
  "Mathematics",
  "Science & Biology",
  "Physics & Chemistry",
  "Computer Science",
  "History & Humanities",
  "Economics & Business",
];

const STARTER_QUESTIONS = [
  "How do I solve quadratic equations using the quadratic formula? Show a worked example.",
  "What is the difference between mitosis and meiosis in a quick comparison table?",
  "Explain how HTTP and HTTPS differ when a browser loads a webpage.",
  "How can I structure a strong thesis statement for a history essay?",
];

function formatTime(): string {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function StudyChat({
  messages,
  onUpdateMessages,
  prefilledPrompt,
  onConsumePrefilledPrompt,
  onQuestionSent,
}: StudyChatProps) {
  const [input, setInput] = useState("");
  const [subjectFocus, setSubjectFocus] = useState("General Study");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefilledPrompt) {
      setInput(prefilledPrompt);
      onConsumePrefilledPrompt();
    }
  }, [prefilledPrompt, onConsumePrefilledPrompt]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
      timestamp: formatTime(),
    };

    const nextHistory = [...messages, userMsg];
    onUpdateMessages(() => nextHistory);
    setInput("");
    setError(null);
    setLoading(true);

    try {
      const apiMessages = nextHistory.map((m) => ({ role: m.role, text: m.text }));
      const data = await sendStudyChat(
        apiMessages,
        subjectFocus === "General Study" ? "" : subjectFocus
      );

      const aiMsg: ChatMessage = {
        id: `m-${Date.now()}`,
        role: "model",
        text: data.reply,
        timestamp: formatTime(),
      };

      onUpdateMessages((prev) => [...prev, aiMsg]);
      onQuestionSent(trimmed);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to reach AI Study Chat.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendMessage(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  const handleCopyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setError("Unable to copy message to clipboard.");
    }
  };

  const handleClearChat = () => {
    onUpdateMessages(() => []);
    setError(null);
  };

  return (
    <div className="flex flex-col space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium text-blue-700">Module 04 · Interactive Tutor</p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">AI Study Chat</h1>
          <p className="text-sm text-slate-600">
            Ask educational questions, request worked solutions, and explore follow-up explanations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <label htmlFor="chat-subject-select" className="text-xs font-medium text-slate-600">
            Subject Focus
          </label>
          <select
            id="chat-subject-select"
            value={subjectFocus}
            onChange={(e) => setSubjectFocus(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          >
            {SUBJECT_OPTIONS.map((subj) => (
              <option key={subj} value={subj}>
                {subj}
              </option>
            ))}
          </select>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleClearChat}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              New Chat
            </button>
          )}
        </div>
      </header>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      <section className="flex min-h-[520px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white">
        {/* Conversation Area */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6" aria-live="polite">
          {messages.length === 0 ? (
            <div className="mx-auto flex max-w-2xl flex-col items-center py-8 text-center">
              <MessageSquare className="h-8 w-8 text-blue-700" aria-hidden="true" />
              <h2 className="mt-3 text-lg font-semibold text-slate-900">
                What would you like to study today?
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Ask any academic question below, or start with one of these study prompts.
              </p>

              <div className="mt-6 grid w-full grid-cols-1 gap-2.5 text-left sm:grid-cols-2">
                {STARTER_QUESTIONS.map((q, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => void sendMessage(q)}
                    className="rounded-lg border border-slate-200 bg-slate-50/60 px-4 py-3 text-xs leading-relaxed font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                  >
                    <div className="mb-1 flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-medium text-slate-700">
                        {isUser ? "You" : "AI Study Assistant"}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{msg.timestamp}</span>
                    </div>

                    <div
                      className={`max-w-3xl rounded-xl px-4 py-3.5 text-sm ${
                        isUser
                          ? "bg-[#0F294D] text-white"
                          : "w-full border border-slate-200 bg-slate-50/60 text-slate-800"
                      }`}
                    >
                      {isUser ? (
                        <p className="whitespace-pre-wrap leading-relaxed">{msg.text}</p>
                      ) : (
                        <div className="study-markdown">
                          <Markdown remarkPlugins={[remarkGfm]}>{msg.text}</Markdown>
                        </div>
                      )}
                    </div>

                    {!isUser && (
                      <button
                        type="button"
                        onClick={() => void handleCopyMessage(msg.id, msg.text)}
                        className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-blue-700"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            Copy response
                          </>
                        )}
                      </button>
                    )}
                  </div>
                );
              })}

              {loading && (
                <div className="flex items-start">
                  <div className="inline-flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-blue-800">
                    <Loader2 className="h-4 w-4 animate-spin text-blue-700" aria-hidden="true" />
                    <span>Thinking through your question...</span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-slate-200 bg-slate-50/70 p-4 sm:px-6"
        >
          <div className="flex items-end gap-3">
            <label htmlFor="study-chat-input" className="sr-only">
              Ask an educational question
            </label>
            <textarea
              id="study-chat-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={2}
              placeholder="Ask a question about any subject... (Press Enter to send, Shift+Enter for new line)"
              className="flex-1 resize-none rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex h-[42px] items-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Send
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
