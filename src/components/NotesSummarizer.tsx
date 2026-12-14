import { useState } from "react";
import { Check, Copy, FileText, RotateCcw, Send } from "lucide-react";
import { summarizeNotes } from "../api/studyApi";
import type { SummaryResult, SummaryStyle } from "../types";
import { ErrorBanner } from "./ErrorBanner";
import { LoadingSkeleton } from "./LoadingSkeleton";

interface NotesSummarizerProps {
  onSuccessRecord: (title: string) => void;
}

const SAMPLE_NOTES = `Cellular respiration is the metabolic process by which cells convert chemical energy stored in organic molecules—primarily glucose—into adenosine triphosphate (ATP), the main energy currency of the cell. The overall reaction for aerobic respiration is C6H12O6 + 6O2 -> 6CO2 + 6H2O + energy (ATP and heat).

The process occurs in three primary stages. First, glycolysis takes place in the cytoplasm and does not require oxygen. A single six-carbon glucose molecule is split into two three-carbon pyruvate molecules, yielding a net gain of 2 ATP and 2 NADH. Second, if oxygen is present, pyruvate enters the mitochondrial matrix, is converted to acetyl-CoA, and enters the citric acid cycle (Krebs cycle). Each turn of the cycle releases carbon dioxide and harvests high-energy electrons in the form of NADH and FADH2, producing 2 ATP per glucose molecule.

Finally, oxidative phosphorylation occurs across the inner mitochondrial membrane. Electrons carried by NADH and FADH2 travel down the electron transport chain, powering proton pumps that establish an electrochemical gradient across the membrane. Oxygen acts as the terminal electron acceptor, combining with electrons and protons to form water. Protons then flow back through ATP synthase via chemiosmosis, generating approximately 26 to 28 ATP per glucose molecule. Without oxygen, cells rely on fermentation to regenerate NAD+ so glycolysis can continue, though it produces far less ATP.`;

const STYLE_OPTIONS: Array<{ value: SummaryStyle; label: string }> = [
  { value: "concise", label: "Concise" },
  { value: "bullets", label: "Bullet Points" },
  { value: "detailed", label: "Detailed" },
];

export function NotesSummarizer({ onSuccessRecord }: NotesSummarizerProps) {
  const [notes, setNotes] = useState("");
  const [style, setStyle] = useState<SummaryStyle>("concise");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SummaryResult | null>(null);
  const [copied, setCopied] = useState(false);

  const wordCount = notes.trim() ? notes.trim().split(/\s+/).length : 0;
  const charCount = notes.length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = notes.trim();
    if (trimmed.length < 20) {
      setError("Please paste or enter at least 20 characters of study notes.");
      return;
    }

    setLoading(true);
    setError(null);
    setCopied(false);

    try {
      const data = await summarizeNotes(trimmed, style);
      setResult(data);
      onSuccessRecord(data.title || "Study Notes Summary");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to summarize notes.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    const text = [
      result.title,
      "",
      "Executive Summary:",
      result.executiveSummary,
      "",
      "Key Takeaways:",
      ...result.keyTakeaways.map((item, idx) => `${idx + 1}. ${item}`),
      "",
      "Key Terms:",
      ...result.keyTerms.map((item) => `- ${item.term}: ${item.definition}`),
      "",
      `Study Tip: ${result.studyTip}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Unable to copy to clipboard in this browser.");
    }
  };

  const handleClear = () => {
    setNotes("");
    setResult(null);
    setError(null);
    setCopied(false);
  };

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="text-xs font-medium text-blue-700">Module 01 · Active Reading</p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Notes Summarizer</h1>
        <p className="text-sm text-slate-600">
          Paste lecture notes, textbook passages, or research excerpts to generate a concise,
          exam-ready summary.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label htmlFor="study-notes-input" className="text-sm font-semibold text-slate-900">
            Your Study Notes
          </label>
          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="font-mono tabular-nums">{wordCount} words</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{charCount} / 25,000 chars</span>
          </div>
        </div>

        <textarea
          id="study-notes-input"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={8}
          placeholder="Paste your lecture transcript, chapter notes, or study material here..."
          className="mt-3 w-full resize-y rounded-lg border border-slate-300 bg-slate-50/50 px-4 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
        />

        <div className="mt-4 flex flex-col gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-slate-600">Summary Format</span>
            <div
              className="inline-flex rounded-lg bg-slate-100 p-1"
              role="group"
              aria-label="Summary format"
            >
              {STYLE_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setStyle(option.value)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    style === option.value
                      ? "bg-white text-blue-800 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setNotes(SAMPLE_NOTES);
                setError(null);
              }}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Load Sample Notes
            </button>
            {(notes || result) && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Clear
              </button>
            )}
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {loading ? "Summarizing..." : "Generate Summary"}
            </button>
          </div>
        </div>
      </form>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {loading && <LoadingSkeleton label="Analyzing notes and generating concise summary..." rows={5} />}

      {!loading && result && (
        <section
          aria-live="polite"
          className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
            <div>
              <p className="text-xs text-slate-500">
                Condensed from <span className="font-mono tabular-nums">{result.originalWordCount}</span>{" "}
                words · {result.keyTakeaways.length} takeaways · {result.keyTerms.length} key terms
              </p>
              <h2 className="mt-1.5 text-xl font-bold text-slate-900">{result.title}</h2>
            </div>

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
                  Copy Summary
                </>
              )}
            </button>
          </div>

          <div className="mt-6 space-y-7">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Executive Summary</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-700 sm:text-[15px]">
                {result.executiveSummary}
              </p>
            </div>

            <div className="border-t border-slate-100 pt-6">
              <h3 className="text-sm font-semibold text-slate-900">Key Takeaways</h3>
              <ol className="mt-3 space-y-2.5">
                {result.keyTakeaways.map((point, index) => (
                  <li key={index} className="flex items-start gap-3 text-sm leading-relaxed text-slate-700">
                    <span className="mt-0.5 font-mono text-xs font-semibold text-blue-700 tabular-nums">
                      0{index + 1}.
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ol>
            </div>

            {result.keyTerms.length > 0 && (
              <div className="border-t border-slate-100 pt-6">
                <h3 className="text-sm font-semibold text-slate-900">Essential Terms</h3>
                <dl className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200 bg-slate-50/40">
                  {result.keyTerms.map((item, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 gap-1 px-4 py-3 text-sm sm:grid-cols-3 sm:gap-4"
                    >
                      <dt className="font-semibold text-slate-900">{item.term}</dt>
                      <dd className="text-slate-600 sm:col-span-2">{item.definition}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}

            <div className="rounded-lg border border-blue-200 bg-blue-50/60 px-4 py-3.5">
              <p className="text-xs font-semibold text-blue-900">Revision Tip</p>
              <p className="mt-1 text-sm leading-relaxed text-blue-950/90">{result.studyTip}</p>
            </div>
          </div>
        </section>
      )}

      {!loading && !result && !error && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 px-6 py-10 text-center">
          <FileText className="mx-auto h-7 w-7 text-slate-400" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-800">Ready to condense your notes</p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
            Paste study material above or load the sample biology notes, choose your preferred
            summary format, and click Generate Summary.
          </p>
        </div>
      )}
    </div>
  );
}
