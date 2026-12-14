import { useState } from 'react';
import { CalendarDays, CheckSquare, Clock, FolderGit2, ListChecks, Square } from 'lucide-react';
import type { RoadmapWeek } from '../types/analysis';

interface SkillRoadmapTabProps {
  analysisId: string;
  roadmap: RoadmapWeek[];
  targetLabel: string;
}

type RoadmapViewMode = 'weekly' | '30-60-90';

interface MilestonePhase {
  phaseId: string;
  horizon: string;
  title: string;
  objective: string;
  tasks: Array<{ id: string; label: string }>;
  projectTitle: string;
  deliverable: string;
}

export function SkillRoadmapTab({ analysisId, roadmap, targetLabel }: SkillRoadmapTabProps) {
  const storageKey = `resumepulse_roadmap_progress_${analysisId}`;
  const [completedTasks, setCompletedTasks] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return parsed as Record<string, boolean>;
        }
      }
    } catch (storageErr: unknown) {
      console.error('Failed to read roadmap progress from localStorage:', storageErr);
    }
    return {};
  });
  const [viewMode, setViewMode] = useState<RoadmapViewMode>('weekly');

  const safeRoadmap = roadmap ?? [];

  const toggleTask = (taskKey: string) => {
    setCompletedTasks((prev) => {
      const next = { ...prev, [taskKey]: !prev[taskKey] };
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch (storageErr: unknown) {
        console.error('Failed to persist roadmap progress to localStorage:', storageErr);
      }
      return next;
    });
  };

  const w1 = safeRoadmap[0];
  const w2 = safeRoadmap[1];
  const w3 = safeRoadmap[2];
  const w4 = safeRoadmap[3];

  const phases306090: MilestonePhase[] = [
    {
      phaseId: 'day-30',
      horizon: 'Days 1–30',
      title: 'Core Foundations & Gap Closure',
      objective: `Close immediate technical gaps for ${targetLabel || 'Target Role'} and establish baseline fluency.`,
      tasks: [
        ...(w1?.learningTasks ?? []).map((t, i) => ({ id: `w1-t${i}`, label: t })),
        ...(w2?.learningTasks ?? []).map((t, i) => ({ id: `w2-t${i}`, label: t })),
      ],
      projectTitle: w1?.miniProjectTitle || 'Foundational Implementation Project',
      deliverable: w1?.deliverable || 'Working prototype repository with README & tests',
    },
    {
      phaseId: 'day-60',
      horizon: 'Days 31–60',
      title: 'Production Depth & Portfolio Builds',
      objective: 'Ship observable, production-grade projects demonstrating architecture ownership.',
      tasks: [
        ...(w3?.learningTasks ?? []).map((t, i) => ({ id: `w3-t${i}`, label: t })),
        ...(w4?.learningTasks ?? []).map((t, i) => ({ id: `w4-t${i}`, label: t })),
      ],
      projectTitle: w3?.miniProjectTitle || 'End-to-End Production Build',
      deliverable: w3?.deliverable || 'Deployed service with metrics & telemetry',
    },
    {
      phaseId: 'day-90',
      horizon: 'Days 61–90',
      title: 'System Design & Interview Readiness',
      objective: 'Translate portfolio proof points into STAR stories, architecture walkthroughs, and offer readiness.',
      tasks: [
        {
          id: 'd90-t0',
          label: `Update resume bullets with quantified impact metrics from ${w1?.miniProjectTitle || 'your new projects'}.`,
        },
        {
          id: 'd90-t1',
          label: `Run 3 timed system design & project deep-dive mock sessions tailored to ${targetLabel || 'Target Role'}.`,
        },
        {
          id: 'd90-t2',
          label: `Publish technical case-study writeup summarizing ${w4?.miniProjectTitle || 'architecture trade-offs'}.`,
        },
      ],
      projectTitle: w4?.miniProjectTitle || 'Capstone Architecture Case Study',
      deliverable: w4?.deliverable || 'Portfolio case study + interview-ready architecture diagram',
    },
  ];

  const activeTaskKeys =
    viewMode === 'weekly'
      ? safeRoadmap.flatMap((w) =>
          (w?.learningTasks ?? []).map((_, idx) => `w${w?.weekNumber ?? 1}-t${idx}`)
        )
      : phases306090.flatMap((p) => p.tasks.map((t) => t.id));

  const totalHours = safeRoadmap.reduce((acc, w) => acc + (w?.estimatedHours ?? 0), 0);
  const totalTasks = activeTaskKeys.length;
  const doneCount = activeTaskKeys.filter((k) => Boolean(completedTasks?.[k])).length;
  const progressPct = totalTasks > 0 ? Math.round((doneCount / totalTasks) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              Personalized Skill Roadmap
            </h1>
            <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
              Interactive study checklist and portfolio builds targeting{' '}
              <span className="font-medium text-zinc-900 dark:text-zinc-100">
                {targetLabel || 'Target Role'}
              </span>
              .
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-xs">
              <button
                type="button"
                onClick={() => setViewMode('weekly')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'weekly'
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                <ListChecks className="h-3.5 w-3.5" />
                4-Week Sprint
              </button>
              <button
                type="button"
                onClick={() => setViewMode('30-60-90')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === '30-60-90'
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                30-60-90 Day Plan
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs text-zinc-600 dark:text-zinc-400 font-mono tabular-nums">
              <span>
                {doneCount}/{totalTasks} ({progressPct}%)
              </span>
              <span aria-hidden="true">·</span>
              <span>{totalHours} hrs</span>
            </div>
          </div>
        </div>

        <div className="h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {viewMode === 'weekly' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {safeRoadmap.map((week, wIdx) => {
            const weekNum = week?.weekNumber ?? wIdx + 1;
            return (
              <section
                key={weekNum}
                className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400 tabular-nums">
                      Week 0{weekNum}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
                      <Clock className="h-3.5 w-3.5" />
                      {week?.estimatedHours ?? 0} hrs
                    </span>
                  </div>

                  <div>
                    <h2 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                      {week?.theme || 'Core Skills'}
                    </h2>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {(week?.focusTags ?? []).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium text-indigo-700 dark:text-indigo-300"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4 space-y-2.5">
                    <h3 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                      Learning Tasks
                    </h3>
                    <ul className="space-y-2">
                      {(week?.learningTasks ?? []).map((task, idx) => {
                        const key = `w${weekNum}-t${idx}`;
                        const checked = Boolean(completedTasks?.[key]);
                        return (
                          <li key={key}>
                            <button
                              type="button"
                              onClick={() => toggleTask(key)}
                              className="w-full text-left flex items-start gap-2.5 text-sm group transition-colors duration-150 cursor-pointer"
                            >
                              {checked ? (
                                <CheckSquare className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                              ) : (
                                <Square className="h-4 w-4 text-zinc-400 group-hover:text-indigo-500 mt-0.5 shrink-0" />
                              )}
                              <span
                                className={
                                  checked
                                    ? 'line-through text-zinc-400 dark:text-zinc-500'
                                    : 'text-zinc-700 dark:text-zinc-300'
                                }
                              >
                                {task}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>

                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    <FolderGit2 className="h-4 w-4 shrink-0" />
                    <span>Hands-On Mini-Project</span>
                  </div>
                  <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                    {week?.miniProjectTitle || 'Practical Build'}
                  </h4>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {week?.miniProjectDescription || ''}
                  </p>
                  <p className="text-xs text-zinc-700 dark:text-zinc-300 pt-1">
                    <span className="font-semibold">Deliverable:</span>{' '}
                    {week?.deliverable || 'Working repository'}
                  </p>
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {phases306090.map((phase) => {
            const phaseDone = phase.tasks.filter((t) => Boolean(completedTasks?.[t.id])).length;
            return (
              <section
                key={phase.phaseId}
                className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {phase.horizon}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                      {phaseDone}/{phase.tasks.length} done
                    </span>
                  </div>

                  <div>
                    <h2 className="text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                      {phase.title}
                    </h2>
                    <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                      {phase.objective}
                    </p>
                  </div>

                  <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4 space-y-2.5">
                    <h3 className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                      Milestone Checklist
                    </h3>
                    <ul className="space-y-2.5">
                      {phase.tasks.map((task) => {
                        const checked = Boolean(completedTasks?.[task.id]);
                        return (
                          <li key={task.id}>
                            <button
                              type="button"
                              onClick={() => toggleTask(task.id)}
                              className="w-full text-left flex items-start gap-2.5 text-sm group transition-colors duration-150 cursor-pointer"
                            >
                              {checked ? (
                                <CheckSquare className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                              ) : (
                                <Square className="h-4 w-4 text-zinc-400 group-hover:text-indigo-500 mt-0.5 shrink-0" />
                              )}
                              <span
                                className={
                                  checked
                                    ? 'line-through text-zinc-400 dark:text-zinc-500'
                                    : 'text-zinc-700 dark:text-zinc-300'
                                }
                              >
                                {task.label}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>

                <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4 space-y-1.5">
                  <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    Milestone Capstone
                  </div>
                  <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                    {phase.projectTitle}
                  </div>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    {phase.deliverable}
                  </p>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
