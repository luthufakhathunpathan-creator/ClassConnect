import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Users,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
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
import { SUBJECT_UNDERSTANDING_DATA } from '../lib/demoData';

export function OverviewDashboard() {
  const {
    user,
    isDemoMode,
    assessments,
    doubts,
    studyTasks,
    classrooms,
    setActiveView,
  } = useApp();

  if (!user) return null;

  const isTeacher = user.role === 'teacher';
  const openDoubts = doubts.filter((d) => d.status === 'open').length;
  const pendingTasks = studyTasks.filter((t) => !t.completed).length;
  const avgScore =
    assessments.length > 0
      ? Math.round(
          assessments.reduce((acc, a) => acc + (a.analysis?.understandingScore ?? 0), 0) /
            assessments.length
        )
      : 0;

  const primaryClass = classrooms[0];
  const latestReport = primaryClass?.latestReport;

  return (
    <div className="space-y-8">
      {/* Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
        <div>
          <p className="text-xs font-medium text-[#6D5BD0] mb-1">
            {user.role === 'teacher'
              ? 'Educator Workspace'
              : user.role === 'student'
              ? 'Student Workspace'
              : 'Independent Learner Workspace'}{' '}
            · {isDemoMode ? 'Sample Data Active' : 'Personal Account'}
          </p>
          <h2 className="font-display font-bold text-2xl sm:text-3xl text-[#0F172A] tracking-tight">
            Welcome, {user.displayName.split(' ')[0]}
          </h2>
          <p className="text-sm text-[#475569] mt-1 max-w-2xl">
            {isTeacher
              ? 'Review collective class comprehension, recurring misconceptions, and quick concept-check insights.'
              : 'Track how clearly you understand each topic, surface private doubts, and plan targeted revision.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {isTeacher ? (
            <button
              type="button"
              onClick={() => setActiveView('intelligence')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#6D5BD0] hover:bg-[#5B46C2] text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              Open Doubt Intelligence
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActiveView('personal')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4" />
              New Assessment
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip — Flat Hairline Grid */}
      {isTeacher ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#E2E8F0] rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0]">
          <div className="p-5">
            <p className="text-xs text-[#64748B]">Active Classrooms</p>
            <p className="font-display font-bold text-2xl text-[#0F172A] tabular-nums mt-1">
              {classrooms.length}
            </p>
            <p className="text-xs text-[#475569] mt-1">Invite code enabled</p>
          </div>
          <div className="p-5">
            <p className="text-xs text-[#64748B]">Enrolled Learners</p>
            <p className="font-display font-bold text-2xl text-[#0F172A] tabular-nums mt-1">
              {classrooms.reduce((sum, c) => sum + c.studentCount, 0)}
            </p>
            <p className="text-xs text-[#475569] mt-1">Across all sections</p>
          </div>
          <div className="p-5">
            <p className="text-xs text-[#64748B]">Submitted Responses</p>
            <p className="font-display font-bold text-2xl text-[#0F172A] tabular-nums mt-1">
              {classrooms.reduce((sum, c) => sum + c.submissions.length, 0)}
            </p>
            <p className="text-xs text-[#475569] mt-1">Answers & anonymous doubts</p>
          </div>
          <div className="p-5">
            <p className="text-xs text-[#64748B]">High-Priority Gaps</p>
            <p className="font-display font-bold text-2xl text-[#DC2626] tabular-nums mt-1">
              {latestReport?.doubtClusters.filter((c) => c.urgency === 'high').length ?? 0}
            </p>
            <p className="text-xs text-[#475569] mt-1">Need re-explanation</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-[#E2E8F0] rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0]">
          <div className="p-5">
            <p className="text-xs text-[#64748B]">Recent Check Average</p>
            <p className="font-display font-bold text-2xl text-[#0F172A] tabular-nums mt-1">
              {avgScore}%
            </p>
            <p className="text-xs text-[#475569] mt-1">Snapshot · Not permanent</p>
          </div>
          <div className="p-5">
            <p className="text-xs text-[#64748B]">Assessments Taken</p>
            <p className="font-display font-bold text-2xl text-[#0F172A] tabular-nums mt-1">
              {assessments.length}
            </p>
            <p className="text-xs text-[#475569] mt-1">Personal & classroom</p>
          </div>
          <div className="p-5">
            <p className="text-xs text-[#64748B]">Open Private Doubts</p>
            <p className="font-display font-bold text-2xl text-[#6D5BD0] tabular-nums mt-1">
              {openDoubts}
            </p>
            <p className="text-xs text-[#475569] mt-1">Ready for AI clarity</p>
          </div>
          <div className="p-5">
            <p className="text-xs text-[#64748B]">Study Tasks Remaining</p>
            <p className="font-display font-bold text-2xl text-[#0F172A] tabular-nums mt-1">
              {pendingTasks}
            </p>
            <p className="text-xs text-[#475569] mt-1">Active weekly plan</p>
          </div>
        </div>
      )}

      {/* Main Content Split */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-6">
          {isTeacher && latestReport ? (
            <>
              <div className="flex items-start justify-between gap-4 mb-5">
                <div>
                  <h3 className="font-display font-semibold text-lg text-[#0F172A]">
                    {latestReport.classroomName}
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {latestReport.participatingStudents}/{latestReport.classroomSize} participating ·{' '}
                    {latestReport.provenance === 'sample' ? 'Sample Data' : 'Gemini AI · Live'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveView('intelligence')}
                  className="text-xs font-medium text-[#6D5BD0] hover:underline whitespace-nowrap cursor-pointer"
                >
                  Full Report
                </button>
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={latestReport.topicBreakdown} barSize={32}>
                    <XAxis dataKey="topic" tick={{ fill: '#475569', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: '8px', fontSize: '12px' }}
                    />
                    <Bar dataKey="understood" name="Understood" stackId="s" fill="#2563EB" />
                    <Bar dataKey="needsExplanation" name="Needs Explanation" stackId="s" fill="#A78BFA" />
                    <Bar dataKey="misconception" name="Misconception" stackId="s" fill="#DC2626" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-4 text-sm text-[#475569] leading-relaxed">
                {latestReport.teacherSummary}
              </p>
            </>
          ) : (
            <>
              <div className="flex items-start justify-between gap-4 mb-5">
                <div>
                  <h3 className="font-display font-semibold text-lg text-[#0F172A]">
                    Subject-Wise Understanding
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Continuous snapshot · {isDemoMode ? 'Sample Data' : 'Updated after checks'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveView('profile')}
                  className="text-xs font-medium text-[#2563EB] hover:underline whitespace-nowrap cursor-pointer"
                >
                  Open Profile
                </button>
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={SUBJECT_UNDERSTANDING_DATA} barSize={38}>
                    <XAxis dataKey="subject" tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ background: '#fff', border: '1px solid #E2E8F0', borderRadius: '8px', fontSize: '12px' }}
                    />
                    <Bar dataKey="score" name="Estimated Clarity (%)" fill="#2563EB" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 pt-4 border-t border-[#E2E8F0] grid sm:grid-cols-2 gap-3 text-xs text-[#475569]">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                  <span>Strongest recent grasp: <strong className="text-[#0F172A]">Mathematics (Derivatives)</strong></span>
                </div>
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                  <span>Suggested focus: <strong className="text-[#0F172A]">Action-reaction force pairs</strong></span>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col">
          <h3 className="font-display font-semibold text-lg text-[#0F172A] mb-1">
            {isTeacher ? 'Top Recurring Misconceptions' : 'Recent Learning Activity'}
          </h3>
          <p className="text-xs text-[#64748B] mb-5">
            {isTeacher
              ? 'Grouped from classroom doubts and final checks'
              : 'Jump back into assessments, notes, or private doubts'}
          </p>

          {isTeacher && latestReport ? (
            <div className="space-y-4 flex-1">
              {latestReport.doubtClusters.map((cluster) => (
                <div key={cluster.clusterTitle} className="pb-4 border-b border-[#E2E8F0] last:border-b-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#0F172A]">{cluster.clusterTitle}</span>
                    <span className="font-mono text-xs tabular-nums text-[#DC2626] shrink-0">
                      {cluster.studentCount} students
                    </span>
                  </div>
                  <p className="text-xs text-[#475569] mt-1 leading-relaxed">{cluster.misconception}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4 flex-1">
              {assessments.slice(0, 3).map((a) => (
                <div key={a.id} className="pb-4 border-b border-[#E2E8F0] last:border-b-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#0F172A] truncate">{a.topic}</span>
                    <span className="font-mono text-xs tabular-nums text-[#2563EB] shrink-0">
                      {a.analysis?.understandingScore ?? '—'}%
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {a.subject} · {a.source === 'classroom' ? 'Classroom Check' : 'Personal Check'} ·{' '}
                    {a.provenance === 'ai' ? 'Gemini AI' : 'Sample Data'}
                  </p>
                </div>
              ))}
              {assessments.length === 0 && (
                <p className="text-sm text-[#64748B]">
                  No assessments recorded yet. Generate your first topic check in Personal Learning.
                </p>
              )}
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-[#E2E8F0] flex flex-wrap gap-3">
            {user.role !== 'independent' && (
              <button
                type="button"
                onClick={() => setActiveView('classrooms')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D5BD0] hover:underline cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" />
                Go to Classrooms
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveView('community')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
            >
              Browse Community Connect
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
