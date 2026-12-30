import React, { useState } from 'react';
import {
  Sparkles,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Lightbulb,
  HelpCircle,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { runCommonDoubtIntelligenceApi } from '../lib/api';

export function DoubtIntelligenceView() {
  const { classrooms, selectedClassroomId, setSelectedClassroomId, saveClassroomReport, user } = useApp();
  const activeRoom = classrooms.find((c) => c.id === selectedClassroomId) || classrooms[0];
  const report = activeRoom?.latestReport;

  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');

  const handleRunLiveAnalysis = async () => {
    if (!activeRoom || activeRoom.submissions.length === 0) {
      setError('This classroom needs at least one student answer or doubt before running AI analysis.');
      return;
    }
    setRunning(true);
    setError('');
    try {
      const result = await runCommonDoubtIntelligenceApi({
        classroomId: activeRoom.id,
        classroomName: activeRoom.name,
        topicFocus: activeRoom.subject,
        classroomSize: Math.max(activeRoom.studentCount, activeRoom.submissions.length),
        submissions: activeRoom.submissions.map((s) => ({
          kind: s.kind,
          topic: s.topic,
          content: s.content,
          isAnonymous: s.isAnonymous,
        })),
      });
      saveClassroomReport(activeRoom.id, {
        ...result,
        id: `rep_${Date.now().toString(36)}`,
        classroomId: activeRoom.id,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate Common Doubt Intelligence report.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#6D5BD0] mb-1">
            Flagship Feature · Explains WHY Students Struggle
          </p>
          <h2 className="font-display font-bold text-2xl text-[#0F172A] tracking-tight">
            AI Common Doubt Intelligence
          </h2>
          <p className="text-sm text-[#475569] mt-0.5 max-w-2xl">
            Groups similar doubts, detects repeated incorrect reasoning, counts recurring misconceptions, and recommends next-class improvements.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <select
            value={activeRoom?.id || ''}
            onChange={(e) => setSelectedClassroomId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-sm text-[#0F172A]"
          >
            {classrooms.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.studentCount})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleRunLiveAnalysis}
            disabled={running}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#6D5BD0] hover:bg-[#5B46C2] disabled:opacity-60 text-white text-sm font-medium cursor-pointer whitespace-nowrap"
          >
            {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {running ? 'Analyzing submissions...' : 'Run Live Gemini AI Analysis'}
          </button>
        </div>
      </div>

      {user?.role !== 'teacher' && (
        <div className="p-3.5 rounded-xl bg-[#F3F1FC] border border-[#E4DEF7] text-xs text-[#4C3B9E]">
          Viewing an anonymized classroom intelligence preview. Individual student names and personal learning records stay strictly private.
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
          {error}
        </div>
      )}

      {report ? (
        <div className="space-y-6">
          {/* Teacher Summary & Provenance */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[#64748B]">
                  {report.classroomName} · {report.topicFocus} ·{' '}
                  <span className={report.provenance === 'ai' ? 'text-[#6D5BD0] font-semibold' : 'text-[#475569]'}>
                    {report.provenance === 'ai' ? 'Gemini AI · Live Analysis' : 'Sample Data · Illustrative Report'}
                  </span>
                </p>
                <h3 className="font-display font-bold text-lg text-[#0F172A] mt-1">
                  Teacher Comprehension Summary
                </h3>
              </div>
              <div className="flex items-center gap-6 text-right">
                <div>
                  <p className="font-display font-bold text-2xl text-[#0F172A] tabular-nums">
                    {report.participatingStudents}/{report.classroomSize}
                  </p>
                  <p className="text-xs text-[#64748B]">Participating</p>
                </div>
                <div>
                  <p className="font-display font-bold text-2xl text-[#6D5BD0] tabular-nums">
                    {report.doubtClusters.length}
                  </p>
                  <p className="text-xs text-[#64748B]">Doubt Clusters</p>
                </div>
              </div>
            </div>
            <p className="text-[15px] text-[#334155] leading-relaxed">{report.teacherSummary}</p>
          </div>

          {/* Visual Topic Breakdown + Question-Wise Results */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <div>
                  <h4 className="font-display font-semibold text-base text-[#0F172A]">
                    Topic-Wise Understanding
                  </h4>
                  <p className="text-xs text-[#64748B]">Students understood vs needing explanation vs misconception</p>
                </div>
                <div className="flex items-center gap-3 text-xs text-[#475569]">
                  <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#2563EB]" /> Understood</span>
                  <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#A78BFA]" /> Needs Explanation</span>
                  <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-[#DC2626]" /> Misconception</span>
                </div>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.topicBreakdown} barSize={40}>
                    <XAxis dataKey="topic" tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: '8px', fontSize: '12px' }}
                    />
                    <Bar dataKey="understood" name="Understood" stackId="a" fill="#2563EB" />
                    <Bar dataKey="needsExplanation" name="Needs Explanation" stackId="a" fill="#A78BFA" />
                    <Bar dataKey="misconception" name="Misconception" stackId="a" fill="#DC2626" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
              <div>
                <h4 className="font-display font-semibold text-base text-[#0F172A]">
                  Frequently Incorrect Answers
                </h4>
                <p className="text-xs text-[#64748B]">Most common wrong reasoning per question</p>
              </div>
              <div className="space-y-4">
                {report.questionResults.map((qr) => (
                  <div key={qr.label} className="pb-3.5 border-b border-[#E2E8F0] last:border-b-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#0F172A]">
                        {qr.label}: {qr.concept}
                      </span>
                      <span className="font-mono text-xs tabular-nums text-[#2563EB]">{qr.accuracyPercent}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full mt-2 overflow-hidden">
                      <div
                        className="h-full bg-[#2563EB] rounded-full"
                        style={{ width: `${Math.max(4, Math.min(100, qr.accuracyPercent))}%` }}
                      />
                    </div>
                    <p className="text-xs text-[#475569] mt-1.5">
                      Common trap: {qr.mostCommonWrongAnswer}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Grouped Doubt Clusters */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5">
            <div>
              <h4 className="font-display font-semibold text-base text-[#0F172A]">
                Grouped Common Doubts & Recurring Misconceptions
              </h4>
              <p className="text-xs text-[#64748B]">Understanding the root reasoning errors across the class</p>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {report.doubtClusters.map((c) => (
                <div key={c.clusterTitle} className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`text-xs font-medium inline-flex items-center gap-1 ${
                        c.urgency === 'high'
                          ? 'text-[#DC2626]'
                          : c.urgency === 'medium'
                          ? 'text-[#D97706]'
                          : 'text-[#059669]'
                      }`}
                    >
                      {c.urgency === 'low' ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5" />
                      )}
                      {c.urgency === 'high' ? 'High Priority' : c.urgency === 'medium' ? 'Medium' : 'Low'}
                    </span>
                    <span className="font-mono text-xs tabular-nums text-[#0F172A] font-medium">
                      {c.studentCount} students
                    </span>
                  </div>
                  <h5 className="font-display font-semibold text-sm text-[#0F172A]">{c.clusterTitle}</h5>
                  <p className="text-xs text-[#334155] leading-relaxed">
                    <strong>Misconception:</strong> {c.misconception}
                  </p>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    <strong>Repeated reasoning error:</strong> {c.repeatedIncorrectReasoning}
                  </p>
                  <p className="text-xs text-[#6D5BD0] italic mt-auto pt-2 border-t border-[#E2E8F0]">
                    {c.exampleStudentDoubt}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Teaching Improvements & Suggested Revision Questions */}
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3">
              <h4 className="font-display font-semibold text-base text-[#0F172A] flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-[#2563EB]" /> Recommended Teaching Improvements
              </h4>
              <ul className="space-y-2.5 text-sm text-[#334155]">
                {report.teachingImprovements.map((tip, i) => (
                  <li key={i} className="leading-relaxed">• {tip}</li>
                ))}
              </ul>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3">
              <h4 className="font-display font-semibold text-base text-[#0F172A] flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-[#6D5BD0]" /> Suggested Revision Questions
              </h4>
              <ul className="space-y-2.5 text-sm text-[#334155]">
                {report.suggestedRevisionQuestions.map((q, i) => (
                  <li key={i} className="leading-relaxed">• {q}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-10 text-center">
          <h3 className="font-display font-semibold text-lg text-[#0F172A]">No analysis report yet</h3>
          <p className="text-sm text-[#475569] mt-1">
            Collect student responses or click “Run Live Gemini AI Analysis” above to generate a report.
          </p>
        </div>
      )}
    </div>
  );
}
