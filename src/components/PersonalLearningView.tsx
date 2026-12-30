import React, { useState } from 'react';
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Bookmark,
  Trash2,
  Plus,
  Loader2,
  Send,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  analyzeUnderstandingApi,
  askStudyAssistantApi,
  generateAssessmentApi,
  generateStudyPlanApi,
} from '../lib/api';
import { SUBJECT_OPTIONS } from '../lib/demoData';
import { SafeText } from './SafeText';
import type {
  AssessmentQuestion,
  DifficultyLevel,
  PersonalAssessmentRecord,
  UnderstandingAnalysis,
} from '../types';

type Tab = 'assessment' | 'doubts' | 'workspace';

export function PersonalLearningView() {
  const {
    assessments,
    addAssessment,
    doubts,
    addDoubt,
    updateDoubt,
    deleteDoubt,
    notes,
    addNote,
    deleteNote,
    studyTasks,
    addStudyTask,
    toggleStudyTask,
    deleteStudyTask,
    savedQuestions,
    addSavedQuestion,
    deleteSavedQuestion,
  } = useApp();

  const [tab, setTab] = useState<Tab>('assessment');

  // Assessment state
  const [subject, setSubject] = useState('Physics');
  const [topic, setTopic] = useState("Newton's Third Law & Friction");
  const [level, setLevel] = useState<DifficultyLevel>('Intermediate');
  const [goal, setGoal] = useState('Understand why action-reaction forces act on different bodies');
  const [generating, setGenerating] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [assessError, setAssessError] = useState('');
  const [activeQuestions, setActiveQuestions] = useState<AssessmentQuestion[]>([]);
  const [userAnswers, setUserAnswers] = useState<Record<string, string>>({});
  const [latestAnalysis, setLatestAnalysis] = useState<UnderstandingAnalysis | null>(null);
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null);

  // Doubt Space state
  const [doubtSubject, setDoubtSubject] = useState('Physics');
  const [doubtTopic, setDoubtTopic] = useState('');
  const [doubtText, setDoubtText] = useState('');
  const [solvingDoubtId, setSolvingDoubtId] = useState<string | null>(null);
  const [doubtError, setDoubtError] = useState('');

  // Notes & Planner state
  const [noteTitle, setNoteTitle] = useState('');
  const [noteSubject, setNoteSubject] = useState('Physics');
  const [noteContent, setNoteContent] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSubject, setTaskSubject] = useState('Physics');
  const [taskMinutes, setTaskMinutes] = useState(25);
  const [planningAi, setPlanningAi] = useState(false);
  const [planError, setPlanError] = useState('');

  const handleGenerateAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    setGenerating(true);
    setAssessError('');
    setLatestAnalysis(null);
    setUserAnswers({});
    setSelectedHistoryId(null);
    try {
      const res = await generateAssessmentApi({
        subject,
        topic: topic.trim(),
        level,
        goal: goal.trim(),
        questionCount: 4,
      });
      setActiveQuestions(res.questions || []);
    } catch (err) {
      setAssessError(err instanceof Error ? err.message : 'Unable to generate assessment.');
    } finally {
      setGenerating(false);
    }
  };

  const handleAnalyzeAssessment = async () => {
    if (activeQuestions.length === 0) return;
    setAnalyzing(true);
    setAssessError('');
    try {
      const analysis = await analyzeUnderstandingApi({
        subject,
        topic: topic.trim(),
        level,
        questions: activeQuestions,
        answers: userAnswers,
      });
      setLatestAnalysis(analysis);
      const record: PersonalAssessmentRecord = {
        id: `pa_${Date.now().toString(36)}`,
        subject,
        topic: topic.trim(),
        level,
        goal: goal.trim(),
        source: 'personal',
        provenance: 'ai',
        questions: activeQuestions,
        answers: userAnswers,
        analysis,
        createdAt: new Date().toISOString(),
      };
      await addAssessment(record);
    } catch (err) {
      setAssessError(err instanceof Error ? err.message : 'Unable to analyze responses.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveDoubt = async (e: React.FormEvent, askAiNow: boolean) => {
    e.preventDefault();
    if (!doubtText.trim()) return;
    setDoubtError('');
    const id = `dbt_${Date.now().toString(36)}`;
    await addDoubt({
      id,
      subject: doubtSubject,
      topic: doubtTopic.trim() || doubtSubject,
      question: doubtText.trim(),
      status: 'open',
      provenance: 'user',
      createdAt: new Date().toISOString(),
    });
    const questionCopy = doubtText.trim();
    setDoubtText('');
    setDoubtTopic('');

    if (askAiNow) {
      setSolvingDoubtId(id);
      try {
        const res = await askStudyAssistantApi({
          mode: 'explain',
          subject: doubtSubject,
          prompt: questionCopy,
        });
        await updateDoubt(id, {
          aiExplanation: res.reply,
          status: 'clarified',
          provenance: 'ai',
        });
      } catch (err) {
        setDoubtError(err instanceof Error ? err.message : 'Could not fetch AI explanation.');
      } finally {
        setSolvingDoubtId(null);
      }
    }
  };

  const handleExplainExistingDoubt = async (doubtId: string, subj: string, q: string) => {
    setSolvingDoubtId(doubtId);
    setDoubtError('');
    try {
      const res = await askStudyAssistantApi({ mode: 'explain', subject: subj, prompt: q });
      await updateDoubt(doubtId, { aiExplanation: res.reply, status: 'clarified', provenance: 'ai' });
    } catch (err) {
      setDoubtError(err instanceof Error ? err.message : 'Unable to explain doubt right now.');
    } finally {
      setSolvingDoubtId(null);
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    await addNote({
      id: `note_${Date.now().toString(36)}`,
      subject: noteSubject,
      title: noteTitle.trim(),
      content: noteContent.trim(),
      updatedAt: new Date().toISOString(),
    });
    setNoteTitle('');
    setNoteContent('');
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    await addStudyTask({
      id: `task_${Date.now().toString(36)}`,
      subject: taskSubject,
      title: taskTitle.trim(),
      dueDate: new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10),
      durationMinutes: Number(taskMinutes) || 25,
      completed: false,
      provenance: 'user',
    });
    setTaskTitle('');
  };

  const handleGenerateStudyPlan = async () => {
    setPlanningAi(true);
    setPlanError('');
    try {
      const weakTopics = assessments
        .flatMap((a) => a.analysis?.recommendedRevisionTopics || [])
        .slice(0, 4);
      const res = await generateStudyPlanApi({
        subject: noteSubject,
        goal: 'Close conceptual misconceptions through focused active recall',
        weakTopics,
      });
      for (const task of res.tasks) {
        await addStudyTask({
          id: `task_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
          title: task.title,
          subject: task.subject,
          dueDate: task.dueDate,
          durationMinutes: task.durationMinutes,
          completed: false,
          provenance: 'ai',
        });
      }
    } catch (err) {
      setPlanError(err instanceof Error ? err.message : 'Unable to generate study plan.');
    } finally {
      setPlanningAi(false);
    }
  };

  const selectedHistory = assessments.find((a) => a.id === selectedHistoryId);
  const shownAnalysis = latestAnalysis || selectedHistory?.analysis || null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-[#0F172A] tracking-tight">
            Personal Learning
          </h2>
          <p className="text-sm text-[#475569] mt-0.5">
            Learn independently on any topic—no classroom or teacher required.
          </p>
        </div>

        {/* Segmented Control */}
        <div className="inline-flex items-center p-1 bg-[#E2E8F0]/60 rounded-lg self-start">
          {(
            [
              { id: 'assessment', label: 'Assessment Studio' },
              { id: 'doubts', label: 'Private Doubt Space' },
              { id: 'workspace', label: 'Notes & Planner' },
            ] as { id: Tab; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                tab === item.id ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: Topic Selection -> Understanding Assessment -> Analysis & Feedback */}
      {tab === 'assessment' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 space-y-6">
            <form onSubmit={handleGenerateAssessment} className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
              <div>
                <h3 className="font-display font-semibold text-base text-[#0F172A]">
                  1. Topic Selection
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Powered by Gemini AI · Evaluates reasoning, not memorization
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">Subject</label>
                <select
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm bg-white focus:outline-none focus:border-[#2563EB]"
                >
                  {SUBJECT_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">Topic</label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., Derivatives, Recursion, Supply & Demand"
                  required
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">Learning Level</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['Foundation', 'Intermediate', 'Advanced'] as DifficultyLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setLevel(lvl)}
                      className={`py-2 px-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                        level === lvl
                          ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]'
                          : 'border-[#E2E8F0] text-[#475569] hover:border-[#CBD5E1]'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1.5">Learning Goal</label>
                <textarea
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  rows={2}
                  placeholder="What do you want to understand clearly?"
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2563EB] resize-none"
                />
              </div>

              {assessError && (
                <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
                  {assessError}
                </div>
              )}

              <button
                type="submit"
                disabled={generating}
                className="w-full py-2.5 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-medium transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                {generating ? 'Designing questions...' : 'Generate Understanding Check'}
              </button>
            </form>

            {/* History list */}
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-5">
              <h4 className="font-display font-semibold text-sm text-[#0F172A] mb-3">
                Assessment History
              </h4>
              <div className="space-y-2.5">
                {assessments.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveQuestions([]);
                      setLatestAnalysis(null);
                      setSelectedHistoryId(item.id);
                    }}
                    className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                      selectedHistoryId === item.id
                        ? 'border-[#2563EB] bg-[#EFF6FF]/60'
                        : 'border-[#E2E8F0] hover:border-[#CBD5E1]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-[#0F172A] truncate">{item.topic}</span>
                      <span className="font-mono text-xs tabular-nums text-[#2563EB]">
                        {item.analysis?.understandingScore ?? '—'}%
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {item.subject} · {item.provenance === 'ai' ? 'Gemini AI · Live' : 'Sample Data'}
                    </p>
                  </button>
                ))}
                {assessments.length === 0 && (
                  <p className="text-xs text-[#64748B]">Your completed checks will appear here.</p>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 space-y-6">
            {/* Active Generated Questions */}
            {activeQuestions.length > 0 && !latestAnalysis && (
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#E2E8F0]">
                  <div>
                    <h3 className="font-display font-semibold text-lg text-[#0F172A]">
                      2. Understanding Assessment: {topic}
                    </h3>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      {subject} · {level} · Gemini AI · Live Generated Questions
                    </p>
                  </div>
                </div>

                {activeQuestions.map((q, idx) => (
                  <div key={q.id} className="pb-6 border-b border-[#E2E8F0] last:border-b-0 last:pb-0 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="text-xs text-[#64748B]">
                        Question {idx + 1} · {q.type.toUpperCase()} · {q.difficulty} · Tests: {q.conceptTested}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          addSavedQuestion({
                            id: `sq_${Date.now().toString(36)}_${idx}`,
                            subject,
                            topic,
                            prompt: q.prompt,
                            note: `Concept tested: ${q.conceptTested}`,
                            createdAt: new Date().toISOString(),
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs text-[#2563EB] hover:underline shrink-0 cursor-pointer"
                      >
                        <Bookmark className="w-3.5 h-3.5" /> Save
                      </button>
                    </div>
                    <p className="text-[15px] font-medium text-[#0F172A] leading-relaxed">{q.prompt}</p>

                    {q.type === 'mcq' && Array.isArray(q.options) && q.options.length > 0 ? (
                      <div className="space-y-2 pt-1">
                        {q.options.map((opt) => {
                          const selected = userAnswers[q.id] === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setUserAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                              className={`w-full text-left px-4 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer ${
                                selected
                                  ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8] font-medium'
                                  : 'border-[#E2E8F0] hover:border-[#CBD5E1] text-[#334155]'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <textarea
                        value={userAnswers[q.id] || ''}
                        onChange={(e) => setUserAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        rows={3}
                        placeholder="Explain your reasoning in your own words..."
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2563EB]"
                      />
                    )}
                  </div>
                ))}

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={handleAnalyzeAssessment}
                    disabled={analyzing}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#6D5BD0] hover:bg-[#5B46C2] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                    {analyzing ? 'Analyzing your reasoning...' : 'Analyze My Understanding'}
                  </button>
                </div>
              </div>
            )}

            {/* Analysis & Personalized Feedback View */}
            {shownAnalysis && (
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
                  <div>
                    <p className="text-xs font-medium text-[#6D5BD0] mb-1">
                      Understanding Snapshot ·{' '}
                      {shownAnalysis.provenance === 'ai' ? 'Gemini AI · Live Analysis' : 'Sample Data'}
                    </p>
                    <h3 className="font-display font-bold text-xl text-[#0F172A]">
                      {shownAnalysis.estimatedLevel}
                    </h3>
                    <p className="text-xs text-[#64748B] mt-1 max-w-xl">{shownAnalysis.levelCaveat}</p>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <div className="font-display font-bold text-3xl text-[#2563EB] tabular-nums">
                      {shownAnalysis.understandingScore}%
                    </div>
                    <div className="text-xs text-[#64748B]">Estimated clarity</div>
                  </div>
                </div>

                {shownAnalysis.summary && (
                  <p className="text-sm text-[#334155] leading-relaxed">{shownAnalysis.summary}</p>
                )}

                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="text-xs font-semibold text-[#059669] mb-2.5 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> What You Understood
                    </h4>
                    <ul className="space-y-2 text-sm text-[#334155]">
                      {shownAnalysis.strengths.map((s, i) => (
                        <li key={i} className="leading-relaxed">• {s}</li>
                      ))}
                      {shownAnalysis.strengths.length === 0 && <li className="text-[#64748B]">Keep answering to surface strengths.</li>}
                    </ul>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-[#DC2626] mb-2.5 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4" /> Concepts to Clarify
                    </h4>
                    <ul className="space-y-2 text-sm text-[#334155]">
                      {shownAnalysis.misunderstandings.map((m, i) => (
                        <li key={i} className="leading-relaxed">• {m}</li>
                      ))}
                      {shownAnalysis.misunderstandings.length === 0 && <li className="text-[#64748B]">No major misconceptions flagged here.</li>}
                    </ul>
                  </div>
                </div>

                {shownAnalysis.questionBreakdown && shownAnalysis.questionBreakdown.length > 0 && (
                  <div className="pt-4 border-t border-[#E2E8F0] space-y-4">
                    <h4 className="font-display font-semibold text-sm text-[#0F172A]">
                      Question-by-Question Reasoning Feedback
                    </h4>
                    {shownAnalysis.questionBreakdown.map((item) => (
                      <div key={item.questionId} className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium text-[#0F172A]">{item.prompt}</p>
                          <span
                            className={`text-xs font-medium shrink-0 inline-flex items-center gap-1 ${
                              item.understandingStatus === 'understood'
                                ? 'text-[#059669]'
                                : item.understandingStatus === 'partial'
                                ? 'text-[#D97706]'
                                : 'text-[#DC2626]'
                            }`}
                          >
                            {item.understandingStatus === 'understood' ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <XCircle className="w-3.5 h-3.5" />
                            )}
                            {item.understandingStatus === 'understood'
                              ? 'Understood'
                              : item.understandingStatus === 'partial'
                              ? 'Partial'
                              : 'Misconception'}
                          </span>
                        </div>
                        <p className="text-xs text-[#64748B]">Your answer: {item.userAnswer || '(blank)'}</p>
                        <p className="text-xs text-[#334155] leading-relaxed">{item.explanation}</p>
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-4 border-t border-[#E2E8F0] grid md:grid-cols-2 gap-6">
                  <div>
                    <h4 className="text-xs font-semibold text-[#0F172A] mb-2">Recommended Topics to Revise</h4>
                    <ul className="space-y-1.5 text-sm text-[#475569]">
                      {shownAnalysis.recommendedRevisionTopics.map((t, i) => (
                        <li key={i}>• {t}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="text-xs font-semibold text-[#0F172A] mb-2">Suggested Next Activities</h4>
                    <ul className="space-y-1.5 text-sm text-[#475569]">
                      {shownAnalysis.suggestedNextActivities.map((act, i) => (
                        <li key={i}>• {act}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {activeQuestions.length === 0 && !shownAnalysis && (
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-10 text-center">
                <h3 className="font-display font-semibold text-lg text-[#0F172A]">
                  Start a focused understanding check
                </h3>
                <p className="text-sm text-[#475569] mt-2 max-w-md mx-auto leading-relaxed">
                  Enter any topic on the left to generate a custom MCQ, short-answer, and conceptual assessment powered by Gemini AI—or click a past assessment in your history to inspect its feedback.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Private Personal Doubt Space */}
      {tab === 'doubts' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
            <div>
              <h3 className="font-display font-semibold text-base text-[#0F172A]">
                Private Doubt Space
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Only you can see these doubts. Write freely and ask Gemini AI for a simple explanation.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">Subject</label>
                <select
                  value={doubtSubject}
                  onChange={(e) => setDoubtSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm bg-white focus:outline-none focus:border-[#2563EB]"
                >
                  {SUBJECT_OPTIONS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#334155] mb-1">Sub-topic</label>
                <input
                  type="text"
                  value={doubtTopic}
                  onChange={(e) => setDoubtTopic(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2563EB]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#334155] mb-1">Your Doubt</label>
              <textarea
                value={doubtText}
                onChange={(e) => setDoubtText(e.target.value)}
                rows={4}
                placeholder="Write what confuses you without worrying about phrasing..."
                className="w-full px-3 py-2.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            {doubtError && (
              <p className="text-xs text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-2.5">
                {doubtError}
              </p>
            )}

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={(e) => handleSaveDoubt(e, true)}
                disabled={Boolean(solvingDoubtId) || !doubtText.trim()}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#6D5BD0] hover:bg-[#5B46C2] disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Save & Explain with AI
              </button>
              <button
                type="button"
                onClick={(e) => handleSaveDoubt(e, false)}
                disabled={!doubtText.trim()}
                className="py-2.5 px-4 rounded-lg border border-[#CBD5E1] hover:bg-[#F8FAFC] disabled:opacity-50 text-sm font-medium text-[#0F172A] cursor-pointer"
              >
                Save Only
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            {doubts.map((d) => (
              <div key={d.id} className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#64748B]">
                      {d.subject} · {d.topic || 'General'} ·{' '}
                      {d.status === 'clarified' ? 'Clarified' : d.status === 'revisit' ? 'Marked to Revisit' : 'Open'} ·{' '}
                      {d.provenance === 'ai' ? 'Gemini AI · Live' : d.provenance === 'sample' ? 'Sample Data' : 'Saved Note'}
                    </p>
                    <h4 className="font-medium text-[15px] text-[#0F172A] mt-1">{d.question}</h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteDoubt(d.id)}
                    className="p-1.5 text-[#94A3B8] hover:text-[#DC2626] rounded cursor-pointer"
                    aria-label="Delete doubt"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {d.aiExplanation ? (
                  <div className="p-4 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <SafeText text={d.aiExplanation} />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleExplainExistingDoubt(d.id, d.subject, d.question)}
                    disabled={solvingDoubtId === d.id}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D5BD0] hover:underline cursor-pointer"
                  >
                    {solvingDoubtId === d.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    Ask Gemini AI to explain this
                  </button>
                )}

                <div className="flex items-center gap-4 pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      updateDoubt(d.id, { status: d.status === 'revisit' ? 'clarified' : 'revisit' })
                    }
                    className="text-[#475569] hover:text-[#0F172A] cursor-pointer"
                  >
                    {d.status === 'revisit' ? 'Mark Clarified' : 'Flag to Revisit'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      addSavedQuestion({
                        id: `sq_${Date.now().toString(36)}`,
                        subject: d.subject,
                        topic: d.topic,
                        prompt: d.question,
                        note: d.aiExplanation?.slice(0, 200) || '',
                        createdAt: new Date().toISOString(),
                      })
                    }
                    className="text-[#2563EB] hover:underline cursor-pointer"
                  >
                    Bookmark Question
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: Notes, Saved Questions & Study Planner */}
      {tab === 'workspace' && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* Study Planner */}
          <div className="lg:col-span-6 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-semibold text-base text-[#0F172A]">Study Planner</h3>
                <p className="text-xs text-[#64748B]">Weekly active-recall plan tied to your learning gaps</p>
              </div>
              <button
                type="button"
                onClick={handleGenerateStudyPlan}
                disabled={planningAi}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F3F1FC] text-[#5B46C2] hover:bg-[#E8E3FA] text-xs font-medium cursor-pointer"
              >
                {planningAi ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                Suggest via AI
              </button>
            </div>

            {planError && <p className="text-xs text-[#DC2626]">{planError}</p>}

            <form onSubmit={handleAddTask} className="flex flex-wrap gap-2">
              <input
                type="text"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="Add a focused study task..."
                className="flex-1 min-w-[160px] px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2563EB]"
              />
              <select
                value={taskSubject}
                onChange={(e) => setTaskSubject(e.target.value)}
                className="px-2.5 py-2 rounded-lg border border-[#CBD5E1] text-xs bg-white"
              >
                {SUBJECT_OPTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <input
                type="number"
                min={5}
                max={240}
                value={taskMinutes}
                onChange={(e) => setTaskMinutes(Number(e.target.value))}
                className="w-16 px-2 py-2 rounded-lg border border-[#CBD5E1] text-xs tabular-nums"
                aria-label="Minutes"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </form>

            <div className="divide-y divide-[#E2E8F0]">
              {studyTasks.map((t) => (
                <div key={t.id} className="py-3 flex items-start justify-between gap-3">
                  <label className="flex items-start gap-3 cursor-pointer flex-1 min-w-0">
                    <input
                      type="checkbox"
                      checked={t.completed}
                      onChange={() => toggleStudyTask(t.id)}
                      className="mt-1 rounded border-[#CBD5E1] accent-[#2563EB]"
                    />
                    <div className="min-w-0">
                      <p className={`text-sm ${t.completed ? 'line-through text-[#94A3B8]' : 'text-[#0F172A]'}`}>
                        {t.title}
                      </p>
                      <p className="text-xs text-[#64748B] tabular-nums">
                        {t.subject} · {t.durationMinutes} min · Due {t.dueDate}
                        {t.provenance === 'ai' ? ' · Gemini AI' : ''}
                      </p>
                    </div>
                  </label>
                  <button
                    type="button"
                    onClick={() => deleteStudyTask(t.id)}
                    className="p-1 text-[#94A3B8] hover:text-[#DC2626] cursor-pointer"
                    aria-label="Delete task"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Personal Notes + Saved Questions */}
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
              <h3 className="font-display font-semibold text-base text-[#0F172A]">Personal Notes</h3>
              <form onSubmit={handleAddNote} className="space-y-2.5">
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                    placeholder="Note title"
                    className="col-span-2 px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2563EB]"
                  />
                  <select
                    value={noteSubject}
                    onChange={(e) => setNoteSubject(e.target.value)}
                    className="px-2.5 py-2 rounded-lg border border-[#CBD5E1] text-xs bg-white"
                  >
                    {SUBJECT_OPTIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <textarea
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                  rows={2}
                  placeholder="Write a key intuition or checklist..."
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2563EB]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-medium cursor-pointer"
                >
                  Save Note
                </button>
              </form>

              <div className="space-y-3 pt-2">
                {notes.map((n) => (
                  <div key={n.id} className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#0F172A]">{n.title}</p>
                        <p className="text-xs text-[#64748B]">{n.subject}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteNote(n.id)}
                        className="p-1 text-[#94A3B8] hover:text-[#DC2626] cursor-pointer"
                        aria-label="Delete note"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-[#334155] whitespace-pre-line mt-2 leading-relaxed">{n.content}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-3">
              <h3 className="font-display font-semibold text-base text-[#0F172A]">Saved Questions</h3>
              <div className="space-y-3">
                {savedQuestions.map((sq) => (
                  <div key={sq.id} className="p-3.5 rounded-lg border border-[#E2E8F0]">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-[#0F172A]">{sq.prompt}</p>
                      <button
                        type="button"
                        onClick={() => deleteSavedQuestion(sq.id)}
                        className="p-1 text-[#94A3B8] hover:text-[#DC2626] cursor-pointer shrink-0"
                        aria-label="Remove saved question"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-[#64748B] mt-1">{sq.subject} · {sq.topic}</p>
                    {sq.note && <p className="text-xs text-[#475569] mt-1.5">{sq.note}</p>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
