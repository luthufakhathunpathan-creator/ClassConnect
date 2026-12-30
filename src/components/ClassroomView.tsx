import React, { useState, useEffect } from 'react';
import {
  Plus,
  Copy,
  Check,
  Clock,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  Loader2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SUBJECT_OPTIONS } from '../lib/demoData';
import { generateAssessmentApi } from '../lib/api';
import type { ClassroomAssessment } from '../types';

export function ClassroomView() {
  const {
    user,
    classrooms,
    selectedClassroomId,
    setSelectedClassroomId,
    createClassroom,
    joinClassroomByCode,
    addClassroomAssessment,
    submitToClassroom,
    setActiveView,
  } = useApp();

  const isTeacher = user?.role === 'teacher';
  const activeRoom = classrooms.find((c) => c.id === selectedClassroomId) || classrooms[0];

  // Create classroom form (teacher)
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newSubject, setNewSubject] = useState('Physics');
  const [newDesc, setNewDesc] = useState('');

  // Join classroom form (student)
  const [joinCode, setJoinCode] = useState('');
  const [joinFeedback, setJoinFeedback] = useState('');

  // Copy invite code feedback
  const [copiedCode, setCopiedCode] = useState('');

  // Teacher post assessment / 10-minute final check
  const [newQuizTitle, setNewQuizTitle] = useState('');
  const [newQuizTopic, setNewQuizTopic] = useState('');
  const [newQuizKind, setNewQuizKind] = useState<ClassroomAssessment['kind']>('final_10min');
  const [creatingQuiz, setCreatingQuiz] = useState(false);
  const [quizError, setQuizError] = useState('');

  // Student submission / anonymous doubt
  const [doubtTopic, setDoubtTopic] = useState('');
  const [doubtContent, setDoubtContent] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [submitNotice, setSubmitNotice] = useState('');

  // Active 10-minute quiz taker (student)
  const [activeAssessmentId, setActiveAssessmentId] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState(600);

  useEffect(() => {
    if (!activeAssessmentId) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeAssessmentId]);

  const handleCopyCode = (code: string) => {
    void navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 1800);
  };

  const handleCreateClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await createClassroom({
      name: newName,
      subject: newSubject,
      description: newDesc || 'Interactive classroom connected to Common Doubt Intelligence.',
    });
    setNewName('');
    setNewDesc('');
    setShowCreate(false);
  };

  const handleJoinClassroom = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await joinClassroomByCode(joinCode);
    setJoinFeedback(result.message);
    if (result.ok) setJoinCode('');
  };

  const handlePostQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom || !newQuizTitle.trim() || !newQuizTopic.trim()) return;
    setCreatingQuiz(true);
    setQuizError('');
    try {
      const res = await generateAssessmentApi({
        subject: activeRoom.subject,
        topic: newQuizTopic.trim(),
        level: 'Intermediate',
        goal: 'Surface common classroom misconceptions quickly',
        questionCount: 3,
      });
      const assessment: ClassroomAssessment = {
        id: `ca_${Date.now().toString(36)}`,
        classroomId: activeRoom.id,
        title: newQuizTitle.trim(),
        topic: newQuizTopic.trim(),
        durationMinutes: newQuizKind === 'final_10min' ? 10 : 15,
        kind: newQuizKind,
        status: 'active',
        questions: res.questions,
        createdAt: new Date().toISOString(),
      };
      addClassroomAssessment(activeRoom.id, assessment);
      setNewQuizTitle('');
      setNewQuizTopic('');
    } catch (err) {
      setQuizError(err instanceof Error ? err.message : 'Unable to generate quiz questions.');
    } finally {
      setCreatingQuiz(false);
    }
  };

  const handleSubmitDoubt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom || !doubtContent.trim()) return;
    await submitToClassroom(activeRoom.id, {
      id: `sub_${Date.now().toString(36)}`,
      classroomId: activeRoom.id,
      studentLabel: isAnonymous ? 'Anonymous' : user?.displayName || 'Student',
      isAnonymous,
      topic: doubtTopic.trim() || activeRoom.subject,
      kind: 'doubt',
      content: doubtContent.trim(),
      createdAt: new Date().toISOString(),
      provenance: 'user',
    });
    setDoubtContent('');
    setDoubtTopic('');
    setSubmitNotice(
      isAnonymous
        ? 'Submitted anonymously. Your teacher will see the concept doubt without your name.'
        : 'Doubt shared privately with your instructor.'
    );
    setTimeout(() => setSubmitNotice(''), 4000);
  };

  const activeAssessment = activeRoom?.assessments.find((a) => a.id === activeAssessmentId);

  const handleSubmitAssessment = async () => {
    if (!activeRoom || !activeAssessment) return;
    const summaryText = activeAssessment.questions
      .map((q, idx) => `Q${idx + 1} (${q.conceptTested}): ${quizAnswers[q.id] || '(blank)'}`)
      .join(' | ');
    await submitToClassroom(activeRoom.id, {
      id: `sub_${Date.now().toString(36)}`,
      classroomId: activeRoom.id,
      assessmentId: activeAssessment.id,
      studentLabel: isAnonymous ? 'Anonymous' : user?.displayName || 'Student',
      isAnonymous,
      topic: activeAssessment.topic,
      kind: 'answer',
      content: summaryText,
      answerMap: quizAnswers,
      createdAt: new Date().toISOString(),
      provenance: 'user',
    });
    setActiveAssessmentId(null);
    setQuizAnswers({});
    setSubmitNotice('Your responses were recorded digitally. Your teacher can now include them in Common Doubt Intelligence.');
    setTimeout(() => setSubmitNotice(''), 4500);
  };

  const formatTimer = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl text-[#0F172A] tracking-tight">
            {isTeacher ? 'Classrooms & Assessments' : 'My Classrooms'}
          </h2>
          <p className="text-sm text-[#475569] mt-0.5">
            {isTeacher
              ? 'Manage rooms, invite students with a simple code (no QR required), and launch 10-minute final checks.'
              : 'Answer quizzes digitally, participate quietly, and submit doubts anonymously whenever you prefer.'}
          </p>
        </div>

        {isTeacher && (
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium cursor-pointer whitespace-nowrap self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            Create Classroom
          </button>
        )}
      </div>

      {/* Create classroom panel */}
      {isTeacher && showCreate && (
        <form onSubmit={handleCreateClassroom} className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
          <h3 className="font-display font-semibold text-base text-[#0F172A]">Create a New Classroom</h3>
          <div className="grid sm:grid-cols-3 gap-4">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Classroom name (e.g., Math 102)"
              required
              className="sm:col-span-2 px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2563EB]"
            />
            <select
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm bg-white"
            >
              {SUBJECT_OPTIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <input
            type="text"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Brief description for students"
            className="w-full px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2563EB]"
          />
          <div className="flex gap-2.5">
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-medium cursor-pointer">
              Create Classroom
            </button>
            <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-sm text-[#475569] cursor-pointer">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Student Join Box */}
      {!isTeacher && (
        <form onSubmit={handleJoinClassroom} className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-[#0F172A]">Join a Classroom with Code</p>
            <p className="text-xs text-[#64748B]">No QR scan needed. Try sample codes: PHY201 or DSA204</p>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="e.g. PHY201"
              maxLength={10}
              className="w-36 px-3 py-2 rounded-lg border border-[#CBD5E1] font-mono text-sm uppercase focus:outline-none focus:border-[#2563EB]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium cursor-pointer whitespace-nowrap"
            >
              Join
            </button>
          </div>
          {joinFeedback && <p className="text-xs text-[#2563EB] sm:ml-2">{joinFeedback}</p>}
        </form>
      )}

      {/* Classroom Tabs / Selector */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {classrooms.map((room) => {
          const active = room.id === activeRoom?.id;
          return (
            <button
              key={room.id}
              type="button"
              onClick={() => setSelectedClassroomId(room.id)}
              className={`text-left p-5 rounded-xl border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#EFF6FF]/60 border-[#2563EB]'
                  : 'bg-white border-[#E2E8F0] hover:border-[#CBD5E1]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-medium text-[#6D5BD0]">
                  {room.subject} {room.isSample ? '· Sample Data' : ''}
                </span>
                <span className="font-mono text-xs text-[#475569] tabular-nums">
                  {room.joinCode}
                </span>
              </div>
              <h3 className="font-display font-semibold text-base text-[#0F172A] mt-1">{room.name}</h3>
              <p className="text-xs text-[#64748B] mt-2 flex items-center gap-1.5 tabular-nums">
                <Users className="w-3.5 h-3.5" />
                {room.studentCount} students · {room.submissions.length} submissions
              </p>
            </button>
          );
        })}
      </div>

      {/* Selected Classroom Detail */}
      {activeRoom && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
                <div>
                  <h3 className="font-display font-bold text-xl text-[#0F172A]">{activeRoom.name}</h3>
                  <p className="text-sm text-[#475569] mt-1">{activeRoom.description}</p>
                  <p className="text-xs text-[#64748B] mt-2">
                    Instructor: {activeRoom.teacherName} · {activeRoom.studentCount} enrolled
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyCode(activeRoom.joinCode)}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#CBD5E1] hover:bg-[#F8FAFC] text-xs font-mono text-[#0F172A] cursor-pointer"
                >
                  {copiedCode === activeRoom.joinCode ? <Check className="w-3.5 h-3.5 text-[#059669]" /> : <Copy className="w-3.5 h-3.5" />}
                  Code: {activeRoom.joinCode}
                </button>
              </div>

              {submitNotice && (
                <div className="p-3 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-xs text-[#1E40AF]">
                  {submitNotice}
                </div>
              )}

              {/* Active Assessment Taker for Students */}
              {activeAssessment ? (
                <div className="space-y-5 pt-2">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0]">
                    <div>
                      <h4 className="font-display font-semibold text-base text-[#0F172A]">{activeAssessment.title}</h4>
                      <p className="text-xs text-[#64748B]">{activeAssessment.topic}</p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-[#6D5BD0] tabular-nums">
                      <Clock className="w-4 h-4" />
                      {formatTimer(timeLeft)}
                    </span>
                  </div>

                  {activeAssessment.questions.map((q, idx) => (
                    <div key={q.id} className="space-y-2.5">
                      <p className="text-sm font-medium text-[#0F172A]">
                        {idx + 1}. {q.prompt}
                      </p>
                      {q.type === 'mcq' && q.options ? (
                        <div className="space-y-1.5">
                          {q.options.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setQuizAnswers((p) => ({ ...p, [q.id]: opt }))}
                              className={`w-full text-left px-3.5 py-2 rounded-lg border text-sm cursor-pointer ${
                                quizAnswers[q.id] === opt
                                  ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]'
                                  : 'border-[#E2E8F0] hover:border-[#CBD5E1] text-[#334155]'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <textarea
                          rows={2}
                          value={quizAnswers[q.id] || ''}
                          onChange={(e) => setQuizAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                          placeholder="Write your reasoning..."
                          className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2563EB]"
                        />
                      )}
                    </div>
                  ))}

                  <label className="flex items-center gap-2 text-xs text-[#475569] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isAnonymous}
                      onChange={(e) => setIsAnonymous(e.target.checked)}
                      className="accent-[#6D5BD0]"
                    />
                    Submit my response anonymously to the class report
                  </label>

                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={handleSubmitAssessment}
                      className="px-5 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium cursor-pointer"
                    >
                      Submit Answers
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveAssessmentId(null)}
                      className="px-4 py-2.5 rounded-lg border border-[#CBD5E1] text-sm text-[#475569] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display font-semibold text-sm text-[#0F172A]">
                      Quizzes & Final 10-Minute Concept Checks
                    </h4>
                    {isTeacher && (
                      <button
                        type="button"
                        onClick={() => setActiveView('intelligence')}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#6D5BD0] hover:underline cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> View Common Doubt Report
                      </button>
                    )}
                  </div>

                  {activeRoom.assessments.map((assess) => (
                    <div key={assess.id} className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#0F172A]">{assess.title}</p>
                        <p className="text-xs text-[#64748B] tabular-nums mt-0.5">
                          {assess.topic} · {assess.durationMinutes} min · {assess.questions.length} questions
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveAssessmentId(assess.id);
                          setTimeLeft(assess.durationMinutes * 60);
                        }}
                        className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-medium cursor-pointer whitespace-nowrap"
                      >
                        {isTeacher ? 'Preview Check' : 'Start Check'}
                      </button>
                    </div>
                  ))}
                  {activeRoom.assessments.length === 0 && (
                    <p className="text-xs text-[#64748B]">No quizzes posted in this room yet.</p>
                  )}
                </div>
              )}
            </div>

            {/* Teacher: Post New Quiz / Final 10-Minute Check */}
            {isTeacher && (
              <form onSubmit={handlePostQuiz} className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
                <div>
                  <h4 className="font-display font-semibold text-base text-[#0F172A]">
                    Post New Quiz or Final 10-Minute Assessment
                  </h4>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Gemini AI drafts 3 conceptual questions aligned to your topic.
                  </p>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={newQuizTitle}
                    onChange={(e) => setNewQuizTitle(e.target.value)}
                    placeholder="Title (e.g., Exit Check: Conservation of Momentum)"
                    required
                    className="px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2563EB]"
                  />
                  <input
                    type="text"
                    value={newQuizTopic}
                    onChange={(e) => setNewQuizTopic(e.target.value)}
                    placeholder="Topic focus"
                    required
                    className="px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2563EB]"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setNewQuizKind('final_10min')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                        newQuizKind === 'final_10min' ? 'border-[#6D5BD0] bg-[#F3F1FC] text-[#5B46C2]' : 'border-[#E2E8F0] text-[#475569]'
                      }`}
                    >
                      Final 10-Min Check
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewQuizKind('quiz')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                        newQuizKind === 'quiz' ? 'border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]' : 'border-[#E2E8F0] text-[#475569]'
                      }`}
                    >
                      Topic Quiz
                    </button>
                  </div>
                  <button
                    type="submit"
                    disabled={creatingQuiz}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#6D5BD0] hover:bg-[#5B46C2] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                  >
                    {creatingQuiz ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    {creatingQuiz ? 'Generating...' : 'Generate & Post'}
                  </button>
                </div>
                {quizError && <p className="text-xs text-[#DC2626]">{quizError}</p>}
              </form>
            )}
          </div>

          {/* Right Column: Anonymous Doubt Box (Student) OR Submitted Responses Feed (Teacher) */}
          <div className="lg:col-span-5 space-y-6">
            {!isTeacher ? (
              <form onSubmit={handleSubmitDoubt} className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
                <div>
                  <h4 className="font-display font-semibold text-base text-[#0F172A]">
                    Ask a Doubt Quietly
                  </h4>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Participate without raising your hand publicly. Your teacher sees collective themes.
                  </p>
                </div>
                <input
                  type="text"
                  value={doubtTopic}
                  onChange={(e) => setDoubtTopic(e.target.value)}
                  placeholder="Topic (e.g., Collisions, Work-Energy)"
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2563EB]"
                />
                <textarea
                  value={doubtContent}
                  onChange={(e) => setDoubtContent(e.target.value)}
                  rows={4}
                  required
                  placeholder="What part of today’s class still feels confusing?"
                  className="w-full px-3 py-2.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#2563EB]"
                />
                <label className="flex items-center gap-2 text-xs text-[#334155] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="accent-[#6D5BD0]"
                  />
                  <ShieldCheck className="w-4 h-4 text-[#6D5BD0]" />
                  Submit anonymously (hide my name from instructor)
                </label>
                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-lg bg-[#6D5BD0] hover:bg-[#5B46C2] text-white text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Submit Classroom Doubt
                </button>
              </form>
            ) : (
              <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-display font-semibold text-base text-[#0F172A]">
                    Student Answers & Doubts
                  </h4>
                  <span className="font-mono text-xs text-[#64748B] tabular-nums">
                    {activeRoom.submissions.length} items
                  </span>
                </div>
                <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
                  {activeRoom.submissions.map((s) => (
                    <div key={s.id} className="p-3.5 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0]">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#64748B] mb-1">
                        <span className="font-medium text-[#0F172A]">
                          {s.isAnonymous ? 'Anonymous Student' : s.studentLabel}
                        </span>
                        <span>{s.kind === 'doubt' ? 'Doubt' : 'Answer'} · {s.topic}</span>
                      </div>
                      <p className="text-sm text-[#334155] leading-relaxed">{s.content}</p>
                    </div>
                  ))}
                  {activeRoom.submissions.length === 0 && (
                    <p className="text-xs text-[#64748B]">Waiting for student responses.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
