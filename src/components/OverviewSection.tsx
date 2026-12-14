import { ArrowRight, BookOpen, FileText, ListChecks, MessageSquare } from "lucide-react";
import type { StudyActivityStats, StudySection } from "../types";

interface OverviewSectionProps {
  stats: StudyActivityStats;
  onNavigate: (section: StudySection) => void;
}

const FEATURE_MODULES: Array<{
  id: StudySection;
  index: string;
  title: string;
  subtitle: string;
  description: string;
  actionLabel: string;
  icon: typeof FileText;
}> = [
  {
    id: "summarizer",
    index: "01",
    title: "Notes Summarizer",
    subtitle: "Structured revision sheets · Key terms",
    description:
      "Paste lecture notes, textbook chapters, or reading excerpts to generate a concise executive summary, takeaways, and essential terminology.",
    actionLabel: "Open Summarizer",
    icon: FileText,
  },
  {
    id: "mcq",
    index: "02",
    title: "MCQ Generator",
    subtitle: "5 questions · 4 options · Instant explanations",
    description:
      "Enter any subject or exam topic to create a five-question multiple-choice quiz with interactive grading and detailed answer rationales.",
    actionLabel: "Create Quiz",
    icon: ListChecks,
  },
  {
    id: "explainer",
    index: "03",
    title: "Concept Explainer",
    subtitle: "Plain English · Real-world examples",
    description:
      "Break down difficult academic concepts into clear plain-English explanations, step-by-step logic, examples, and a self-check prompt.",
    actionLabel: "Explain a Concept",
    icon: BookOpen,
  },
  {
    id: "chat",
    index: "04",
    title: "AI Study Chat",
    subtitle: "Multi-turn tutoring · Subject focus",
    description:
      "Ask follow-up educational questions across science, mathematics, humanities, or programming and receive guided step-by-step answers.",
    actionLabel: "Start Study Chat",
    icon: MessageSquare,
  },
];

export function OverviewSection({ stats, onNavigate }: OverviewSectionProps) {
  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="rounded-xl border border-blue-900/10 bg-[#0F294D] px-6 py-8 text-white sm:px-8">
        <p className="text-xs font-medium text-blue-200">
          AI Study Assistant · Smart Learning System
        </p>
        <h1 className="mt-2 max-w-2xl text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Focused AI study tools for clearer notes, active recall, and deeper understanding.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-blue-100 sm:text-base">
          Choose a learning module below to condense raw notes, test your readiness with five-question
          quizzes, unpack challenging academic topics, or work through questions in an interactive
          study chat.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate("summarizer")}
            className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-[#0F294D] transition-colors hover:bg-blue-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F294D]"
          >
            Summarize Notes
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate("chat")}
            className="inline-flex items-center gap-2 rounded-lg border border-blue-300/35 bg-blue-950/40 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-900/60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Ask Study Chat
          </button>
        </div>
      </section>

      {/* Session Activity Strip (Real browser-tracked metrics) */}
      <section aria-label="Current session study activity">
        <div className="grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <div className="px-5 py-4">
            <p className="text-xs font-medium text-slate-500">Notes Summarized</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {stats.summariesGenerated}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs font-medium text-slate-500">MCQ Quizzes Graded</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {stats.quizzesCompleted}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs font-medium text-slate-500">Concepts Explained</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {stats.conceptsExplained}
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-xs font-medium text-slate-500">Study Questions Asked</p>
            <p className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {stats.chatQuestionsAsked}
            </p>
          </div>
        </div>
      </section>

      {/* Four Core Feature Modules */}
      <section aria-labelledby="modules-heading">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 id="modules-heading" className="text-lg font-semibold text-slate-900">
            Learning Workspace
          </h2>
          <span className="text-xs text-slate-500">4 interactive modules</span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {FEATURE_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <article
                key={mod.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-blue-300"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-slate-500">
                      {mod.index}. {mod.subtitle}
                    </span>
                    <Icon className="h-5 w-5 shrink-0 text-blue-700" aria-hidden="true" />
                  </div>
                  <h3 className="mt-2.5 text-lg font-semibold text-slate-900">{mod.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{mod.description}</p>
                </div>

                <div className="mt-6 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => onNavigate(mod.id)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 transition-colors hover:text-blue-900 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
                  >
                    {mod.actionLabel}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Recent Session History */}
      <section aria-labelledby="recent-activity-heading">
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 id="recent-activity-heading" className="text-base font-semibold text-slate-900">
              Recent Study Activity
            </h2>
            <span className="text-xs text-slate-500">Saved locally in this browser</span>
          </div>

          {stats.recentItems.length === 0 ? (
            <div className="px-6 py-8 text-center">
              <p className="text-sm font-medium text-slate-700">No study sessions recorded yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Your summarized notes, generated quizzes, explained concepts, and study questions
                will appear here as you work.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {stats.recentItems.slice(0, 6).map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-4 px-6 py-3.5 hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{item.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {item.feature} · {item.timestamp}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.section)}
                    className="text-xs font-semibold text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0"
                  >
                    Open
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
