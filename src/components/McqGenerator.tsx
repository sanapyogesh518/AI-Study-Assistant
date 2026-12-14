import { useState } from "react";
import { CheckCircle2, Eye, ListChecks, RefreshCw, RotateCcw, Send, XCircle } from "lucide-react";
import { generateMcqs } from "../api/studyApi";
import type { McqDifficulty, McqResult } from "../types";
import { ErrorBanner } from "./ErrorBanner";
import { LoadingSkeleton } from "./LoadingSkeleton";

interface McqGeneratorProps {
  onQuizGraded: (title: string) => void;
}

const DIFFICULTY_OPTIONS: Array<{ value: McqDifficulty; label: string }> = [
  { value: "foundational", label: "Foundational" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

const QUICK_TOPICS = [
  "Photosynthesis",
  "Data Structures & Algorithms",
  "Newton's Laws of Motion",
  "Macroeconomics & Inflation",
];

const OPTION_LETTERS = ["A", "B", "C", "D"];

export function McqGenerator({ onQuizGraded }: McqGeneratorProps) {
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState<McqDifficulty>("intermediate");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<McqResult | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [revealAll, setRevealAll] = useState(false);

  const runGeneration = async (targetTopic: string, targetDifficulty: McqDifficulty) => {
    const trimmed = targetTopic.trim();
    if (trimmed.length < 2) {
      setError("Please enter an academic topic to generate five multiple-choice questions.");
      return;
    }

    setLoading(true);
    setError(null);
    setSelectedAnswers({});
    setSubmitted(false);
    setRevealAll(false);

    try {
      const data = await generateMcqs(trimmed, targetDifficulty);
      setQuiz(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate MCQs.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    await runGeneration(topic, difficulty);
  };

  const handleSelectOption = (questionIndex: number, optionIndex: number) => {
    if (submitted) return;
    setSelectedAnswers((prev) => ({ ...prev, [questionIndex]: optionIndex }));
  };

  const answeredCount = Object.keys(selectedAnswers).length;
  const totalQuestions = quiz?.questions.length ?? 0;

  const score = quiz
    ? quiz.questions.reduce((acc, q, idx) => {
        return selectedAnswers[idx] === q.correctIndex ? acc + 1 : acc;
      }, 0)
    : 0;

  const handleGradeQuiz = () => {
    if (!quiz) return;
    setSubmitted(true);
    setRevealAll(true);
    onQuizGraded(`${quiz.topicTitle} (${score}/${quiz.questions.length})`);
  };

  const handleRetake = () => {
    setSelectedAnswers({});
    setSubmitted(false);
    setRevealAll(false);
  };

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="text-xs font-medium text-blue-700">Module 02 · Exam Practice</p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">MCQ Generator</h1>
        <p className="text-sm text-slate-600">
          Enter any subject or exam topic to generate five multiple-choice questions with four
          options, correct answers, and explanations.
        </p>
      </header>

      <form
        onSubmit={handleSubmitForm}
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
      >
        <label htmlFor="mcq-topic-input" className="block text-sm font-semibold text-slate-900">
          Study Topic
        </label>
        <div className="mt-2.5 flex flex-col gap-3 sm:flex-row">
          <input
            id="mcq-topic-input"
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g., Cell Mitosis, TCP/IP Networking, Organic Chemistry Functional Groups"
            className="flex-1 rounded-lg border border-slate-300 bg-slate-50/50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {loading ? "Generating..." : "Generate 5 MCQs"}
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-slate-600">Difficulty Level</span>
            <div
              className="inline-flex rounded-lg bg-slate-100 p-1"
              role="group"
              aria-label="Difficulty level"
            >
              {DIFFICULTY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setDifficulty(opt.value)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    difficulty === opt.value
                      ? "bg-white text-blue-800 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500">Try:</span>
            {QUICK_TOPICS.map((item) => (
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
        </div>
      </form>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {loading && (
        <LoadingSkeleton label="Creating five multiple-choice questions with explanations..." rows={5} />
      )}

      {!loading && quiz && (
        <section className="space-y-5" aria-live="polite">
          {/* Quiz Header & Score Summary */}
          <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs text-slate-500">
                <span className="capitalize">{quiz.difficulty}</span> level ·{" "}
                <span className="font-mono tabular-nums">{totalQuestions}</span> questions ·{" "}
                <span className="font-mono tabular-nums">
                  {answeredCount}/{totalQuestions}
                </span>{" "}
                answered
              </p>
              <h2 className="mt-1 text-xl font-bold text-slate-900">{quiz.topicTitle}</h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {submitted && (
                <div className="mr-2 text-right">
                  <p className="text-xs text-slate-500">Final Score</p>
                  <p className="font-mono text-lg font-bold text-blue-800 tabular-nums">
                    {score} / {totalQuestions} ({Math.round((score / totalQuestions) * 100)}%)
                  </p>
                </div>
              )}

              {!submitted && (
                <button
                  type="button"
                  onClick={() => setRevealAll((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  {revealAll ? "Hide Answer Key" : "Study Answer Key"}
                </button>
              )}

              {submitted && (
                <button
                  type="button"
                  onClick={handleRetake}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Retake Quiz
                </button>
              )}

              <button
                type="button"
                onClick={() => runGeneration(quiz.topicTitle, difficulty)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                New Set
              </button>
            </div>
          </div>

          {/* Question List */}
          <div className="space-y-4">
            {quiz.questions.map((q, qIdx) => {
              const userChoice = selectedAnswers[qIdx];
              const isCorrect = userChoice === q.correctIndex;
              const showFeedback = submitted || revealAll;

              return (
                <article
                  key={qIdx}
                  className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
                >
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="text-base font-semibold leading-snug text-slate-900">
                      <span className="mr-2 font-mono text-sm text-blue-700 tabular-nums">
                        0{qIdx + 1}.
                      </span>
                      {q.question}
                    </h3>

                    {submitted && (
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 text-xs font-semibold whitespace-nowrap ${
                          isCorrect ? "text-emerald-700" : "text-red-700"
                        }`}
                      >
                        {isCorrect ? (
                          <>
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            Correct
                          </>
                        ) : (
                          <>
                            <XCircle className="h-4 w-4" aria-hidden="true" />
                            Incorrect
                          </>
                        )}
                      </span>
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {q.options.map((opt, optIdx) => {
                      const isSelected = userChoice === optIdx;
                      const isRightOption = q.correctIndex === optIdx;

                      let buttonClasses =
                        "border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/40";

                      if (showFeedback) {
                        if (isRightOption) {
                          buttonClasses = "border-emerald-500 bg-emerald-50/70 text-emerald-950";
                        } else if (submitted && isSelected && !isRightOption) {
                          buttonClasses = "border-red-400 bg-red-50/70 text-red-950";
                        } else {
                          buttonClasses = "border-slate-200 bg-slate-50/50 text-slate-500";
                        }
                      } else if (isSelected) {
                        buttonClasses = "border-blue-600 bg-blue-50 text-blue-950";
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={submitted}
                          onClick={() => handleSelectOption(qIdx, optIdx)}
                          className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 disabled:cursor-default ${buttonClasses}`}
                        >
                          <span className="mt-0.5 font-mono text-xs font-bold text-slate-500">
                            {OPTION_LETTERS[optIdx] ?? optIdx + 1}.
                          </span>
                          <span className="flex-1 leading-snug">{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {showFeedback && (
                    <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
                      <p className="text-xs font-semibold text-slate-900">
                        Correct Answer: Option {OPTION_LETTERS[q.correctIndex]} —{" "}
                        {q.options[q.correctIndex]}
                      </p>
                      <p className="mt-1 leading-relaxed text-slate-700">{q.explanation}</p>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {/* Submit Quiz Bar */}
          {!submitted && (
            <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-6 py-4 sm:flex-row sm:items-center">
              <p className="text-sm text-slate-600">
                Selected{" "}
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {answeredCount} of {totalQuestions}
                </span>{" "}
                answers. Submit when ready to grade and review all explanations.
              </p>
              <button
                type="button"
                onClick={handleGradeQuiz}
                disabled={answeredCount === 0}
                className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                Check Answers
              </button>
            </div>
          )}
        </section>
      )}

      {!loading && !quiz && !error && (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 px-6 py-10 text-center">
          <ListChecks className="mx-auto h-7 w-7 text-slate-400" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-slate-800">
            Practice with tailored five-question quizzes
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
            Enter a chapter, concept, or exam topic above to generate five questions with four
            choices, graded feedback, and clear explanations.
          </p>
        </div>
      )}
    </div>
  );
}
