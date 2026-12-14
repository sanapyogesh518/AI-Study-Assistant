import { useCallback, useEffect, useState } from "react";
import { Menu, MessageSquare } from "lucide-react";
import { AboutSection } from "./components/AboutSection";
import { ConceptExplainer } from "./components/ConceptExplainer";
import { McqGenerator } from "./components/McqGenerator";
import { NotesSummarizer } from "./components/NotesSummarizer";
import { OverviewSection } from "./components/OverviewSection";
import { Sidebar } from "./components/Sidebar";
import { StudyChat } from "./components/StudyChat";
import type { ChatMessage, StudyActivityStats, StudySection } from "./types";

const STATS_STORAGE_KEY = "ai_study_assistant_stats_v1";

const DEFAULT_STATS: StudyActivityStats = {
  summariesGenerated: 0,
  quizzesCompleted: 0,
  conceptsExplained: 0,
  chatQuestionsAsked: 0,
  recentItems: [],
};

const SECTION_LABELS: Record<StudySection, string> = {
  overview: "Dashboard",
  summarizer: "Notes Summarizer",
  mcq: "MCQ Generator",
  explainer: "Concept Explainer",
  chat: "AI Study Chat",
  about: "About System",
};

function loadStats(): StudyActivityStats {
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return DEFAULT_STATS;
    const parsed = JSON.parse(raw) as Partial<StudyActivityStats>;
    return {
      summariesGenerated: parsed.summariesGenerated ?? 0,
      quizzesCompleted: parsed.quizzesCompleted ?? 0,
      conceptsExplained: parsed.conceptsExplained ?? 0,
      chatQuestionsAsked: parsed.chatQuestionsAsked ?? 0,
      recentItems: Array.isArray(parsed.recentItems) ? parsed.recentItems : [],
    };
  } catch {
    return DEFAULT_STATS;
  }
}

export default function App() {
  const [activeSection, setActiveSection] = useState<StudySection>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [stats, setStats] = useState<StudyActivityStats>(loadStats);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [prefilledChatPrompt, setPrefilledChatPrompt] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
    } catch {
      // Ignore storage quota errors
    }
  }, [stats]);

  const recordActivity = useCallback(
    (
      key: keyof Pick<
        StudyActivityStats,
        "summariesGenerated" | "quizzesCompleted" | "conceptsExplained" | "chatQuestionsAsked"
      >,
      feature: StudyActivityStats["recentItems"][number]["feature"],
      section: StudySection,
      title: string
    ) => {
      const timestamp = new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
      setStats((prev) => ({
        ...prev,
        [key]: prev[key] + 1,
        recentItems: [
          {
            id: `${section}-${Date.now()}`,
            feature,
            section,
            title: title.length > 72 ? `${title.slice(0, 72)}...` : title,
            timestamp,
          },
          ...prev.recentItems,
        ].slice(0, 12),
      }));
    },
    []
  );

  const handleAskFollowUp = useCallback((prompt: string) => {
    setPrefilledChatPrompt(prompt);
    setActiveSection("chat");
  }, []);

  const handleConsumePrefilledPrompt = useCallback(() => {
    setPrefilledChatPrompt(null);
  }, []);

  return (
    <div className="flex min-h-screen bg-[#F8FAFC] text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
              <button
                type="button"
                onClick={() => setActiveSection("overview")}
                className="truncate text-slate-500 transition-colors hover:text-slate-900 whitespace-nowrap"
              >
                Smart Learning System
              </button>
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <span className="truncate font-semibold text-slate-900 whitespace-nowrap">
                {SECTION_LABELS[activeSection]}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeSection !== "chat" ? (
              <button
                type="button"
                onClick={() => setActiveSection("chat")}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                Ask Study Chat
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveSection("overview")}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                All Modules
              </button>
            )}
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {activeSection === "overview" && (
            <OverviewSection stats={stats} onNavigate={setActiveSection} />
          )}

          {activeSection === "summarizer" && (
            <NotesSummarizer
              onSuccessRecord={(title) =>
                recordActivity("summariesGenerated", "Notes Summarizer", "summarizer", title)
              }
            />
          )}

          {activeSection === "mcq" && (
            <McqGenerator
              onQuizGraded={(title) =>
                recordActivity("quizzesCompleted", "MCQ Generator", "mcq", title)
              }
            />
          )}

          {activeSection === "explainer" && (
            <ConceptExplainer
              onConceptExplained={(title) =>
                recordActivity("conceptsExplained", "Concept Explainer", "explainer", title)
              }
              onAskFollowUp={handleAskFollowUp}
            />
          )}

          {activeSection === "chat" && (
            <StudyChat
              messages={chatMessages}
              onUpdateMessages={setChatMessages}
              prefilledPrompt={prefilledChatPrompt}
              onConsumePrefilledPrompt={handleConsumePrefilledPrompt}
              onQuestionSent={(questionText) =>
                recordActivity("chatQuestionsAsked", "AI Study Chat", "chat", questionText)
              }
            />
          )}

          {activeSection === "about" && <AboutSection onNavigate={setActiveSection} />}
        </main>

        {/* Quiet Academic Footer */}
        <footer className="border-t border-slate-200 bg-white px-4 py-4 sm:px-8">
          <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 text-xs text-slate-500 sm:flex-row">
            <p>AI Study Assistant – Smart Learning System</p>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setActiveSection("about")}
                className="hover:text-blue-700"
              >
                About System
              </button>
              <button
                type="button"
                onClick={() => setActiveSection("overview")}
                className="hover:text-blue-700"
              >
                Dashboard
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
