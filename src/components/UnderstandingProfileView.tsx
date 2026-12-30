import React from 'react';
import { Lock, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { MASTERY_TRAJECTORY_DATA, SUBJECT_UNDERSTANDING_DATA } from '../lib/demoData';

export function UnderstandingProfileView() {
  const { user, isDemoMode, assessments, setActiveView } = useApp();

  if (!user) return null;

  const strengths = assessments.flatMap((a) => a.analysis?.strengths || []).slice(0, 4);
  const gaps = assessments.flatMap((a) => a.analysis?.recommendedRevisionTopics || []).slice(0, 4);
  const recommendations = assessments.flatMap((a) => a.analysis?.suggestedNextActivities || []).slice(0, 4);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-[#0F172A] tracking-tight">
            Personal Understanding Profile
          </h2>
          <p className="text-sm text-[#475569] mt-0.5">
            Your continuous learning picture connecting personal checks and classroom assessments.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 text-xs text-[#475569] bg-white border border-[#E2E8F0] px-3 py-2 rounded-lg self-start">
          <Lock className="w-3.5 h-3.5 text-[#2563EB]" />
          Private to you · Never shared as rankings
        </div>
      </div>

      {/* Trajectory + Subject Breakdown */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-display font-semibold text-base text-[#0F172A]">
                Improvement Over Time
              </h3>
              <p className="text-xs text-[#64748B]">
                Personal vs classroom checks · {isDemoMode ? 'Sample Trajectory' : 'Illustrative Baseline'}
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#475569]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-[#2563EB] inline-block" /> Personal Learning
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-0.5 bg-[#6D5BD0] inline-block" /> Classroom Checks
              </span>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={MASTERY_TRAJECTORY_DATA}>
                <XAxis dataKey="week" tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis domain={[40, 100]} tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: '8px', fontSize: '12px' }}
                />
                <Line type="monotone" dataKey="personal" name="Personal (%)" stroke="#2563EB" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="classroom" name="Classroom (%)" stroke="#6D5BD0" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6">
          <h3 className="font-display font-semibold text-base text-[#0F172A] mb-1">
            Subject-Wise Understanding
          </h3>
          <p className="text-xs text-[#64748B] mb-4">Estimated clarity snapshots (never permanent labels)</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={SUBJECT_UNDERSTANDING_DATA} layout="vertical" barSize={20}>
                <XAxis type="number" domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="subject" width={110} tick={{ fill: '#334155', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: '8px', fontSize: '12px' }}
                />
                <Bar dataKey="score" name="Clarity (%)" fill="#6D5BD0" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Strengths, Gaps, Next Steps */}
      <div className="grid md:grid-cols-3 gap-6">
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3">
          <h4 className="font-display font-semibold text-sm text-[#059669] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> Topic-Wise Strengths
          </h4>
          <ul className="space-y-2 text-sm text-[#334155]">
            {strengths.length > 0 ? strengths.map((s, i) => <li key={i}>• {s}</li>) : (
              <li className="text-[#64748B]">Complete an assessment to reveal demonstrated strengths.</li>
            )}
          </ul>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3">
          <h4 className="font-display font-semibold text-sm text-[#DC2626] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> Current Learning Gaps
          </h4>
          <ul className="space-y-2 text-sm text-[#334155]">
            {gaps.length > 0 ? gaps.map((g, i) => <li key={i}>• {g}</li>) : (
              <li className="text-[#64748B]">No gaps logged yet.</li>
            )}
          </ul>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3 flex flex-col">
          <h4 className="font-display font-semibold text-sm text-[#2563EB]">
            Personalized Next Steps
          </h4>
          <ul className="space-y-2 text-sm text-[#334155] flex-1">
            {recommendations.length > 0 ? recommendations.map((r, i) => <li key={i}>• {r}</li>) : (
              <li className="text-[#64748B]">Take a short topic check to receive tailored next activities.</li>
            )}
          </ul>
          <button
            type="button"
            onClick={() => setActiveView('personal')}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
          >
            Run a new understanding check <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Assessment History Table */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0]">
          <h3 className="font-display font-semibold text-base text-[#0F172A]">Assessment History</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#F8FAFC] text-xs text-[#64748B] border-b border-[#E2E8F0]">
              <tr>
                <th className="px-6 py-3 font-medium">Topic</th>
                <th className="px-4 py-3 font-medium">Subject</th>
                <th className="px-4 py-3 font-medium">Source</th>
                <th className="px-4 py-3 font-medium">Snapshot</th>
                <th className="px-6 py-3 font-medium text-right">Clarity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {assessments.map((a) => (
                <tr key={a.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-6 py-3.5 font-medium text-[#0F172A]">{a.topic}</td>
                  <td className="px-4 py-3.5 text-[#475569]">{a.subject}</td>
                  <td className="px-4 py-3.5 text-[#475569]">
                    {a.source === 'classroom' ? 'Classroom' : 'Personal'} · {a.provenance === 'ai' ? 'Gemini AI' : 'Sample'}
                  </td>
                  <td className="px-4 py-3.5 text-[#475569]">{a.analysis?.estimatedLevel || 'Recorded'}</td>
                  <td className="px-6 py-3.5 text-right font-mono tabular-nums font-medium text-[#2563EB]">
                    {a.analysis?.understandingScore ?? '—'}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
