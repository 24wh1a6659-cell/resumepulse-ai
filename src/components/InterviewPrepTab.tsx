import { useState } from 'react';
import {
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  ChevronUp,
  MessageSquare,
  ShieldAlert,
  Target,
} from 'lucide-react';
import type { InterviewCategory, InterviewQuestion } from '../types/analysis';

interface InterviewPrepTabProps {
  questions: InterviewQuestion[];
}

const CATEGORIES: Array<'All' | InterviewCategory> = [
  'All',
  'Technical',
  'Project Deep-Dive',
  'System Design',
  'Gap Assessment',
  'Behavioral',
];

export function InterviewPrepTab({ questions }: InterviewPrepTabProps) {
  const [activeCategory, setActiveCategory] = useState<'All' | InterviewCategory>('All');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const safeQuestions = questions ?? [];

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredQuestions =
    activeCategory === 'All'
      ? safeQuestions
      : safeQuestions.filter((q) => q?.category === activeCategory);

  const allExpanded =
    filteredQuestions.length > 0 &&
    filteredQuestions.every((q, idx) => Boolean(expandedIds[q?.id || String(idx)]));

  const handleToggleAll = () => {
    if (allExpanded) {
      setExpandedIds({});
    } else {
      const next: Record<string, boolean> = {};
      filteredQuestions.forEach((q, idx) => {
        next[q?.id || String(idx)] = true;
      });
      setExpandedIds(next);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
            Tailored Mock Interview Prep
          </h1>
          <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
            Targeted questions grounded in your uploaded projects and identified skill gaps, complete with coaching hints.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
          >
            {allExpanded ? (
              <>
                <ChevronsDownUp className="h-3.5 w-3.5 text-zinc-500" />
                Collapse All
              </>
            ) : (
              <>
                <ChevronsUpDown className="h-3.5 w-3.5 text-indigo-500" />
                Expand All Hints
              </>
            )}
          </button>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs">
            {CATEGORIES.map((category) => {
              const isActive = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 shadow-sm'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {filteredQuestions.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs p-8 text-center text-sm text-zinc-600 dark:text-zinc-400">
          No questions matched the &ldquo;{activeCategory}&rdquo; filter. Try selecting &ldquo;All&rdquo;.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredQuestions.map((q, idx) => {
            const key = q?.id || String(idx);
            const isOpen = Boolean(expandedIds[key]);
            const keyPoints = q?.howToAnswer?.keyPoints ?? [];
            return (
              <article
                key={key}
                className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs overflow-hidden"
              >
                <div className="p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                      <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                        Q0{idx + 1}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-zinc-800 dark:text-zinc-100">
                        {q?.category || 'Technical'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{q?.difficulty || 'Intermediate'}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleExpand(key)}
                      aria-expanded={isOpen}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <MessageSquare className="h-3.5 w-3.5 text-indigo-500" />
                      {isOpen ? 'Hide Coaching Hint' : 'How to Answer'}
                      {isOpen ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>

                  <h2 className="text-base sm:text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 leading-snug">
                    {q?.question || ''}
                  </h2>

                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="font-medium text-zinc-700 dark:text-zinc-300">
                      Resume Anchor:
                    </span>{' '}
                    {q?.contextReference || ''}
                  </p>
                </div>

                {isOpen && (
                  <div className="border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-6 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                          <Target className="h-3.5 w-3.5" />
                          <span>What Interviewers Are Testing</span>
                        </div>
                        <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                          {q?.howToAnswer?.whatTheyTest || ''}
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                          <ShieldAlert className="h-3.5 w-3.5" />
                          <span>Pitfall to Avoid</span>
                        </div>
                        <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                          {q?.howToAnswer?.pitfallToAvoid || ''}
                        </p>
                      </div>
                    </div>

                    <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4">
                      <h3 className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2">
                        Strong Answer Talking Points
                      </h3>
                      <ul className="space-y-1.5 text-sm text-zinc-700 dark:text-zinc-300">
                        {keyPoints.map((pt, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="font-mono text-xs text-emerald-500 mt-0.5 tabular-nums">
                              0{i + 1}.
                            </span>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
