import { useState } from 'react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from 'recharts';
import { Briefcase, Check, DollarSign, TrendingUp, AlertTriangle } from 'lucide-react';
import type { CareerRoleMatch } from '../types/analysis';

interface CareerMatchesTabProps {
  careerMatches: CareerRoleMatch[];
  isDarkMode: boolean;
}

export function CareerMatchesTab({ careerMatches, isDarkMode }: CareerMatchesTabProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selectedRole = careerMatches[selectedIndex] || careerMatches[0];

  if (!selectedRole) {
    return (
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 text-center text-sm text-zinc-500">
        No career matches available for this analysis.
      </div>
    );
  }

  const candidateDims = selectedRole.candidateDimensions ?? {
    frontendUi: 0,
    backendApis: 0,
    dataMl: 0,
    cloudDevops: 0,
    systemDesign: 0,
    productLeadership: 0,
  };
  const benchmarkDims = selectedRole.benchmarkDimensions ?? {
    frontendUi: 0,
    backendApis: 0,
    dataMl: 0,
    cloudDevops: 0,
    systemDesign: 0,
    productLeadership: 0,
  };

  const radarData = [
    {
      dimension: 'Frontend & UI',
      candidate: candidateDims.frontendUi ?? 0,
      benchmark: benchmarkDims.frontendUi ?? 0,
    },
    {
      dimension: 'Backend & APIs',
      candidate: candidateDims.backendApis ?? 0,
      benchmark: benchmarkDims.backendApis ?? 0,
    },
    {
      dimension: 'Data & ML',
      candidate: candidateDims.dataMl ?? 0,
      benchmark: benchmarkDims.dataMl ?? 0,
    },
    {
      dimension: 'Cloud & DevOps',
      candidate: candidateDims.cloudDevops ?? 0,
      benchmark: benchmarkDims.cloudDevops ?? 0,
    },
    {
      dimension: 'System Design',
      candidate: candidateDims.systemDesign ?? 0,
      benchmark: benchmarkDims.systemDesign ?? 0,
    },
    {
      dimension: 'Product & Leadership',
      candidate: candidateDims.productLeadership ?? 0,
      benchmark: benchmarkDims.productLeadership ?? 0,
    },
  ];

  const gridStroke = isDarkMode ? '#27272a' : '#e4e4e7';
  const labelFill = isDarkMode ? '#a1a1aa' : '#52525b';

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Top 3 Career Role Recommendations
        </h1>
        <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
          Select any role card below to compare your skill profile against that role&apos;s benchmark across 6 core engineering dimensions.
        </p>
      </div>

      {/* Top 3 Role Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {careerMatches.map((role, idx) => {
          const isSelected = idx === selectedIndex;
          return (
            <button
              key={role.id || role.roleTitle}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              className={`text-left rounded-xl border p-5 transition-colors flex flex-col justify-between gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                isSelected
                  ? 'border-indigo-500 bg-indigo-500/5 dark:bg-indigo-500/10'
                  : 'border-zinc-200/80 dark:border-white/10 bg-white/85 dark:bg-white/[0.02] backdrop-blur-md hover:border-zinc-300 dark:hover:border-zinc-700'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <span className="font-mono tabular-nums font-medium">Rank 0{idx + 1}</span>
                  <span className="font-mono tabular-nums font-semibold text-indigo-600 dark:text-indigo-400">
                    {role.matchPercentage}% Match
                  </span>
                </div>

                <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 leading-snug">
                  {role.roleTitle}
                </h2>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400">
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <DollarSign className="h-3.5 w-3.5 text-emerald-500" />
                    {role.salaryBand}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <TrendingUp className="h-3.5 w-3.5 text-indigo-500" />
                    {role.growthOutlook}
                  </span>
                </div>

                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {role.summary}
                </p>
              </div>

              <div className="border-t border-zinc-200 dark:border-zinc-800 pt-3.5 space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {role.matchingSkills.slice(0, 4).map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300"
                    >
                      <Check className="h-3 w-3 shrink-0" />
                      {skill}
                    </span>
                  ))}
                </div>
                {role.missingSkills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {role.missingSkills.slice(0, 3).map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1 rounded bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:text-amber-300"
                      >
                        <AlertTriangle className="h-3 w-3 shrink-0" />
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Interactive Radar Chart + Dimension Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <section className="xl:col-span-7 rounded-xl border border-zinc-200/80 dark:border-white/10 bg-white/85 dark:bg-white/[0.02] backdrop-blur-md p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                <Briefcase className="h-3.5 w-3.5" />
                <span>Interactive Skill-Gap Benchmark</span>
              </div>
              <h3 className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                Your Profile vs. {selectedRole.roleTitle}
              </h3>
            </div>
            <span className="font-mono text-sm font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
              {selectedRole.matchPercentage}% Fit
            </span>
          </div>

          <div className="h-[360px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                <PolarGrid stroke={gridStroke} />
                <PolarAngleAxis
                  dataKey="dimension"
                  tick={{ fill: labelFill, fontSize: 12, fontWeight: 500 }}
                />
                <PolarRadiusAxis
                  angle={30}
                  domain={[0, 100]}
                  tick={{ fill: labelFill, fontSize: 10 }}
                  axisLine={false}
                />
                <Radar
                  name="Your Profile"
                  dataKey="candidate"
                  stroke="#6366f1"
                  fill="#6366f1"
                  fillOpacity={0.28}
                  strokeWidth={2}
                />
                <Radar
                  name="Target Role Benchmark"
                  dataKey="benchmark"
                  stroke="#10b981"
                  fill="#10b981"
                  fillOpacity={0.14}
                  strokeWidth={2}
                  strokeDasharray="4 4"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDarkMode ? '#18181b' : '#ffffff',
                    borderColor: isDarkMode ? '#27272a' : '#e4e4e7',
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                    color: isDarkMode ? '#f4f4f5' : '#18181b',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="xl:col-span-5 rounded-xl border border-zinc-200/80 dark:border-white/10 bg-white/85 dark:bg-white/[0.02] backdrop-blur-md p-6 flex flex-col justify-between gap-6">
          <div>
            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Dimension Comparison
            </h3>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Numeric delta between your extracted resume depth and role expectations.
            </p>

            <div className="mt-5 divide-y divide-zinc-200 dark:divide-zinc-800">
              {radarData.map((row) => {
                const delta = row.candidate - row.benchmark;
                const deltaLabel = delta >= 0 ? `+${delta}` : `${delta}`;
                return (
                  <div
                    key={row.dimension}
                    className="py-3 flex items-center justify-between gap-4 text-sm"
                  >
                    <span className="font-medium text-zinc-800 dark:text-zinc-200">
                      {row.dimension}
                    </span>
                    <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
                      <span className="text-indigo-600 dark:text-indigo-400">
                        You: {row.candidate}
                      </span>
                      <span className="text-zinc-500 dark:text-zinc-400">
                        Target: {row.benchmark}
                      </span>
                      <span
                        className={`w-10 text-right font-semibold ${
                          delta >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {deltaLabel}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-zinc-200 dark:border-zinc-800 pt-4 space-y-3">
            <div>
              <h4 className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mb-2">
                All Matching Skills
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {selectedRole.matchingSkills.map((s) => (
                  <span
                    key={s}
                    className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-700 dark:text-emerald-300"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-amber-700 dark:text-amber-400 mb-2">
                Priority Skill Gaps for This Role
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {selectedRole.missingSkills.map((s) => (
                  <span
                    key={s}
                    className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-xs text-amber-800 dark:text-amber-300"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
