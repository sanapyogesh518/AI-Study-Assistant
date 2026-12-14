import { useState } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  MessageSquare,
  Send,
} from "lucide-react";
import { explainConcept } from "../api/studyApi";
import type { ExplainLevel, ExplanationResult } from "../types";
import { ErrorBanner } from "./ErrorBanner";
import { LoadingSkeleton } from "./LoadingSkeleton";

interface ConceptExplainerProps {
  onConceptExplained: (title: string) => void;
  onAskFollowUp: (prompt: string) => void;
}

const LEVEL_OPTIONS: Array<{ value: ExplainLevel; label: string }> = [
  { value: "simple", label: "Simple English" },
  { value: "standard", label: "Standard" },
  { value: "deep", label: "Deep Academic" },
];

const SUGGESTED_CONCEPTS = [
  "Quantum Entanglement",
  "Big-O Time Complexity",
  "Opportunity Cost",
  "CRISPR-Cas9 Gene Editing",
];

export function ConceptExplainer({
  onConceptExplained,
  onAskFollowUp,
}: ConceptExplainerProps) {
  const [topic, setTopic] = useState("");
  const [subjectContext, setSubjectContext] = useState("");
  const [level, setLevel] = useState<ExplainLevel>("simple");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ExplanationResult | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = topic.trim();
    if (trimmed.length < 2) {
      setError("Please enter a concept or topic you would like explained.");
      return;
    }

    setLoading(true);
    setError(null);
    setShowAnswer(false);
    setCopied(false);

    try {
      const data = await explainConcept(trimmed, level, subjectContext.trim());
      setResult(data);
      onConceptExplained(data.conceptName || trimmed);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to explain concept.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    const text = [
      result.conceptName,
      result.oneLineDefinition,
      "",
      "Explanation:",
      result.plainEnglishExplanation,
      "",
      "Step-by-Step Breakdown:",
      ...result.stepByStepBreakdown.map((s, idx) => `${idx + 1}. ${s.stepTitle}: ${s.detail}`),
      "",
      "Examples:",
      ...result.examples.map((ex) => `- ${ex.title}: ${ex.scenario}`),
      "",
      `Common Misconception: ${result.commonMisconception.myth} -> Reality: ${result.commonMisconception.reality}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy explanation to clipboard.");
    }
  };

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="text-xs font-medium text-blue-700">Module 03 · Deep Understanding</p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Concept Explainer</h1>
        <p className="text-sm text-slate-600">
          Turn difficult academic topics into clear, plain-English explanations supported by
          concrete real-world examples.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="concept-topic-input"
              className="block text-sm font-semibold text-slate-900"
            >
              Concept or Topic
            </label>
            <input
              id="concept-topic-input"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g., Entropy in Thermodynamics, Recursion, Supply Elasticity"
              className="mt-2 w-full rounded-lg border border-slate-300 bg-slate-50/50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>

          <div>
            <label
              htmlFor="subject-context-input"
              className="block text-sm font-semibold text-slate-900"
            >
              Subject Context <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="subject-context-input"
              type="text"
              value={subjectContext}
              onChange={(e) => setSubjectContext(e.target.value)}
              placeholder="e.g., AP Physics, Economics"
              className="mt-2 w-full rounded-lg border border-slate-300 bg-slate-50/50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-slate-600">Explanation Depth</span>
            <div
              className="inline-flex rounded-lg bg-slate-100 p-1"
              role="group"
              aria-label="Explanation depth"
            >
              {LEVEL_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setLevel(opt.value)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    level === opt.value
                      ? "bg-white text-blue-800 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {loading ? "Explaining..." : "Explain Concept"}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-500">Examples:</span>
          {SUGGESTED_CONCEPTS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setTopic(item);
                setError(null);
              }}
              className="font-medium text-blue-700 underline-offset-2 hover:text-blue-900 hover:underline whitespace-nowrap"
            >
              {item}
            </button>
          ))}
        </div>
      </form>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {loading && (
        <LoadingSkeleton label="Breaking down the concept into simple English with examples..." rows={5} />
      )}

      {!loading && result && (
        <section
          aria-live="polite"
          className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
            <div className="max-w-2xl">
              <p className="text-xs text-slate-500">
                Explanation Guide ·{" "}
                {result.level === "simple"
                  ? "Simple English"
                  : result.level === "deep"
                    ? "Deep Academic"
                    : "Standard"}
              </p>
              <h2 className="mt-1 text-2xl font-bold text-slate-900">{result.conceptName}</h2>
              <p className="mt-2 text-sm font-medium leading-relaxed text-blue-900">
                {result.oneLineDefinition}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy Guide
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  onAskFollowUp(
                    `Can you give me one more worked example of ${result.conceptName} and quiz me on it?`
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100 whitespace-nowrap shrink-0"
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                Ask Follow-up
              </button>
            </div>
          </div>

          <div className="mt-6 space-y-7">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Plain-English Explanation</h3>
              <div className="mt-2 space-y-3 text-sm leading-relaxed text-slate-700 sm:text-[15px]">
                {result.plainEnglishExplanation.split(/\n+/).map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-6">
              <h3 className="text-sm font-semibold text-slate-900">How It Works Step by Step</h3>
              <ol className="mt-3 space-y-3">
                {result.stepByStepBreakdown.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm">
                    <span className="mt-0.5 font-mono text-xs font-semibold text-blue-700 tabular-nums">
                      0{idx + 1}.
                    </span>
                    <div>
                      <p className="font-semibold text-slate-900">{step.stepTitle}</p>
                      <p className="mt-0.5 leading-relaxed text-slate-600">{step.detail}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="border-t border-slate-100 pt-6">
              <h3 className="text-sm font-semibold text-slate-900">Real-World Examples</h3>
              <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                {result.examples.map((ex, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-slate-200 bg-slate-50/50 p-4"
                  >
                    <p className="text-sm font-semibold text-slate-900">{ex.title}</p>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{ex.scenario}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-6">
              <h3 className="text-sm font-semibold text-slate-900">Common Misconception</h3>
              <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-4">
                  <p className="text-xs font-semibold text-amber-900">Common Myth</p>
                  <p className="mt-1 text-sm leading-relaxed text-amber-950">
                    {result.commonMisconception.myth}
                  </p>
                </div>
                <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-4">
                  <p className="text-xs font-semibold text-blue-900">What Actually Happens</p>
                  <p className="mt-1 text-sm leading-relaxed text-blue-950">
                    {result.commonMisconception.reality}
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-6">
              <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
                <p className="text-xs font-semibold text-slate-900">Quick Self-Check</p>
                <p className="mt-1.5 text-sm font-medium text-slate-800">
                  {result.quickCheck.question}
                </p>

                <button
                  type="button"
                  onClick={() => setShowAnswer((prev) => !prev)}
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900"
                >
                  {showAnswer ? (
                    <>
                      Hide Answer
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      Reveal Answer
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </>
                  )}
                </button>

                {showAnswer && (
                  <p className="mt-2.5 border-t border-slate-200 pt-2.5 text-sm leading-relaxed text-slate-700">
                    {result.quickCheck.answer}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {!loading && !result && !error && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 px-6 py-10 text-center">
          <BookOpen className="mx-auto h-7 w-7 text-slate-400" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-800">
            Make challenging topics easy to grasp
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
            Type any academic term, theory, or mechanism above to receive a simple English
            explanation with step-by-step logic, examples, and a quick self-check.
          </p>
        </div>
      )}
    </div>
  );
}
