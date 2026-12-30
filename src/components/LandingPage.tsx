import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Users,
  Compass,
  Menu,
  X,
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

const HERO_IMG = '/src/assets/images/hero_classconnect_workspace_1798635257470.jpg';
const PERSONAL_IMG = '/src/assets/images/personal_learning_visual_1798635258313.jpg';
const CLASSROOM_IMG = '/src/assets/images/classroom_collaboration_visual_1798635257095.jpg';

const ILLUSTRATIVE_COHORT = [
  { topic: 'Topic A', understood: 30, needsHelp: 7, misconception: 3 },
  { topic: 'Topic B', understood: 22, needsHelp: 10, misconception: 8 },
  { topic: 'Topic C', understood: 18, needsHelp: 7, misconception: 15 },
];

export function ClassConnectLogo({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const dim = size === 'sm' ? 'w-7 h-7' : 'w-8 h-8';
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg className={dim} viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#2563EB" />
        <path
          d="M9 19.5C9 15.91 11.91 13 15.5 13C17.45 13 19.2 13.86 20.39 15.22"
          stroke="white"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="21.5" cy="11.5" r="3" fill="#C4B5FD" />
        <circle cx="15.5" cy="19.5" r="2.2" fill="white" />
        <path d="M17.5 19.5H23" stroke="white" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      <span className={`font-display font-bold tracking-tight text-[#0F172A] ${size === 'sm' ? 'text-[17px]' : 'text-[19px]'}`}>
        ClassConnect
      </span>
    </span>
  );
}

export function LandingPage() {
  const { openAuthModal, enterDemoMode } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E2E8F0]">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a href="#top" className="whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#2563EB] rounded-lg">
            <ClassConnectLogo />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#475569]">
            <a href="#pillars" className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0">
              Platform
            </a>
            <a href="#personal" className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0">
              Personal
            </a>
            <a href="#classrooms" className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0">
              Classrooms
            </a>
            <a href="#intelligence" className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0">
              Doubt Intelligence
            </a>
            <a href="#demo" className="hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0">
              Demo Access
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openAuthModal('register')}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get Started
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-lg text-[#475569] hover:bg-[#F1F5F9]"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E2E8F0] bg-white px-6 py-4 flex flex-col gap-3 text-sm font-medium text-[#334155]">
            <a href="#pillars" onClick={() => setMobileMenuOpen(false)}>Platform</a>
            <a href="#personal" onClick={() => setMobileMenuOpen(false)}>Personal Learning</a>
            <a href="#classrooms" onClick={() => setMobileMenuOpen(false)}>Classrooms</a>
            <a href="#intelligence" onClick={() => setMobileMenuOpen(false)}>Doubt Intelligence</a>
            <a href="#demo" onClick={() => setMobileMenuOpen(false)}>Demo Access</a>
            <button
              type="button"
              onClick={() => { setMobileMenuOpen(false); openAuthModal('register'); }}
              className="mt-2 py-2.5 px-4 rounded-lg bg-[#2563EB] text-white text-center"
            >
              Get Started
            </button>
          </div>
        )}
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-6 pt-14 pb-16 lg:pt-20 lg:pb-20">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-[#6D5BD0] mb-4">
                Understand Yourself. Improve Together.
              </p>
              <h1 className="font-display font-bold text-[clamp(2.3rem,4.2vw,3.55rem)] leading-[1.08] tracking-tight text-[#0F172A] text-balance">
                One learning platform built around real understanding.
              </h1>
              <p className="mt-5 text-[16.5px] leading-relaxed text-[#475569] max-w-[58ch]">
                ClassConnect unifies independent personal learning and collaborative classrooms. It diagnoses conceptual gaps, supports quiet doubts privately, and helps educators see why their class is struggling.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => openAuthModal('register')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Get Started Free
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-[#E2E8F0] hover:border-[#CBD5E1] text-[#0F172A] text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
                >
                  Sign In
                </button>
              </div>

              <div className="mt-8 pt-6 border-t border-[#E2E8F0] flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#64748B]">
                <span className="font-medium text-[#0F172A]">Instant Judge Demo:</span>
                <button
                  type="button"
                  onClick={() => enterDemoMode('student')}
                  className="text-[#2563EB] hover:underline font-medium cursor-pointer"
                >
                  Try Student View
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => enterDemoMode('teacher')}
                  className="text-[#6D5BD0] hover:underline font-medium cursor-pointer"
                >
                  Try Teacher View
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => enterDemoMode('independent')}
                  className="text-[#2563EB] hover:underline font-medium cursor-pointer"
                >
                  Try Independent Learner
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[320px] rounded-2xl overflow-hidden border border-[#E2E8F0] bg-[#EFF6FF]">
                <img
                  src={HERO_IMG}
                  alt="Students and educators collaborating calmly in a sunlit ClassConnect study studio"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/75 via-[#0F172A]/15 to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-6 text-white">
                  <p className="text-xs font-medium text-[#C4B5FD] mb-1">
                    Unified Learning System · Personal & Classroom
                  </p>
                  <p className="font-display font-semibold text-lg leading-snug max-w-md">
                    Connecting private understanding profiles with classroom-wide common doubt intelligence.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column role & capability strip below hero */}
          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-4 border-t border-b border-[#E2E8F0] divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0] bg-white rounded-xl overflow-hidden">
            <div className="p-6">
              <p className="font-mono text-xs text-[#64748B] tabular-nums mb-1.5">01</p>
              <h3 className="font-display font-semibold text-[15px] text-[#0F172A]">Personal Assessments</h3>
              <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                MCQ, short-answer, and conceptual checks that diagnose understanding without permanent labels.
              </p>
            </div>
            <div className="p-6">
              <p className="font-mono text-xs text-[#64748B] tabular-nums mb-1.5">02</p>
              <h3 className="font-display font-semibold text-[15px] text-[#0F172A]">Anonymous Doubt Channels</h3>
              <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                Students participate and surface confusion privately without speaking up in front of peers.
              </p>
            </div>
            <div className="p-6">
              <p className="font-mono text-xs text-[#64748B] tabular-nums mb-1.5">03</p>
              <h3 className="font-display font-semibold text-[15px] text-[#0F172A]">Common Doubt Intelligence</h3>
              <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                Clusters recurring misconceptions and explains why the class missed key concepts.
              </p>
            </div>
            <div className="p-6">
              <p className="font-mono text-xs text-[#64748B] tabular-nums mb-1.5">04</p>
              <h3 className="font-display font-semibold text-[15px] text-[#0F172A]">Shared Study Community</h3>
              <p className="text-xs text-[#475569] mt-1 leading-relaxed">
                Subject-wise peer threads, curated resources, and AI tutoring in one calm workspace.
              </p>
            </div>
          </div>
        </section>

        {/* Two Interconnected Modes */}
        <section id="pillars" className="max-w-7xl mx-auto px-6 py-16">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-medium text-[#2563EB] mb-2">One Platform, Two Workflows</p>
            <h2 className="font-display font-bold text-3xl text-[#0F172A] tracking-tight text-balance">
              Built equally for solo learners and entire classrooms.
            </h2>
            <p className="text-[15.5px] text-[#475569] mt-3 leading-relaxed">
              Personal and classroom learning share a single understanding profile—private to each learner, while giving teachers anonymized clarity on collective class needs.
            </p>
          </div>

          <div className="grid lg:grid-cols-2 gap-8">
            <article id="personal" className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#F1F5F9]">
                <img
                  src={PERSONAL_IMG}
                  alt="Calm independent learner desk with concept map notebook and laptop"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-8 flex-1 flex flex-col">
                <p className="text-xs font-medium text-[#2563EB] mb-2">Personal Learning · No classroom required</p>
                <h3 className="font-display font-bold text-2xl text-[#0F172A] mb-3">
                  Understand your own gaps at your own pace
                </h3>
                <p className="text-sm text-[#475569] leading-relaxed mb-5">
                  Choose any subject, topic, and learning goal. Take conceptual assessments, explore your private Doubt Space with Gemini AI, keep organized notes, and track improvement across subjects over time.
                </p>
                <ul className="space-y-2 text-sm text-[#334155] mb-6">
                  <li>Topic-based MCQ, short-answer & conceptual checks</li>
                  <li>Evidence-backed feedback explaining every mistake</li>
                  <li>Saved questions, personal notes & weekly study planner</li>
                </ul>
                <button
                  type="button"
                  onClick={() => enterDemoMode('independent')}
                  className="mt-auto inline-flex items-center gap-2 text-sm font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
                >
                  Open Independent Learner Demo
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </article>

            <article id="classrooms" className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#F1F5F9]">
                <img
                  src={CLASSROOM_IMG}
                  alt="Educator guiding a thoughtful university classroom discussion"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-8 flex-1 flex flex-col">
                <p className="text-xs font-medium text-[#6D5BD0] mb-2">Classroom Learning · Simple invite code, no QR required</p>
                <h3 className="font-display font-bold text-2xl text-[#0F172A] mb-3">
                  Hear every student, including the quietest voices
                </h3>
                <p className="text-sm text-[#475569] leading-relaxed mb-5">
                  Teachers launch quick quizzes or final 10-minute concept checks. Students answer digitally—anonymously whenever they prefer—and receive individual feedback while teachers see collective comprehension.
                </p>
                <ul className="space-y-2 text-sm text-[#334155] mb-6">
                  <li>Create classrooms and invite students with a 6-character code</li>
                  <li>Optional anonymous responses and private doubt submissions</li>
                  <li>Live 10-minute final checks tied to Common Doubt Intelligence</li>
                </ul>
                <button
                  type="button"
                  onClick={() => enterDemoMode('teacher')}
                  className="mt-auto inline-flex items-center gap-2 text-sm font-semibold text-[#6D5BD0] hover:text-[#5B46C2] cursor-pointer"
                >
                  Open Teacher Classroom Demo
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </article>
          </div>
        </section>

        {/* Flagship Feature: Common Doubt Intelligence Preview */}
        <section id="intelligence" className="bg-white border-y border-[#E2E8F0] py-16">
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-5">
                <p className="text-sm font-medium text-[#6D5BD0] mb-2">Flagship Innovation · Sample Classroom Report</p>
                <h2 className="font-display font-bold text-3xl text-[#0F172A] tracking-tight text-balance">
                  Beyond marks and rankings: know why students struggle.
                </h2>
                <p className="text-[15px] text-[#475569] leading-relaxed mt-4">
                  After a classroom check, ClassConnect groups similar doubts, isolates repeated incorrect reasoning, and counts recurring misconceptions—turning 40 individual answers into a clear next-lecture plan.
                </p>

                <div className="mt-6 space-y-3 text-sm text-[#334155] border-t border-[#E2E8F0] pt-5">
                  <div className="flex justify-between">
                    <span>Topic A · F = ma & Linear Motion</span>
                    <span className="font-mono tabular-nums text-[#059669] font-medium">30 understood</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Topic B · Work & Energy Transfer</span>
                    <span className="font-mono tabular-nums text-[#D97706] font-medium">10 need explanation</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Topic C · Action-Reaction Pairs</span>
                    <span className="font-mono tabular-nums text-[#DC2626] font-medium">15 misconception</span>
                  </div>
                </div>

                <p className="mt-4 text-xs text-[#64748B]">
                  Sample Data · Illustrative 40-student Physics 201 cohort
                </p>
              </div>

              <div className="lg:col-span-7 bg-[#F8FAFC] border border-[#E2E8F0] rounded-2xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                  <div>
                    <h3 className="font-display font-semibold text-[16px] text-[#0F172A]">
                      Classroom Understanding Breakdown
                    </h3>
                    <p className="text-xs text-[#64748B]">Students per topic across a 40-learner class</p>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-[#475569]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#2563EB]" /> Understood
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#A78BFA]" /> Needs Explanation
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#DC2626]" /> Misconception
                    </span>
                  </div>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={ILLUSTRATIVE_COHORT} barSize={46}>
                      <XAxis dataKey="topic" tick={{ fill: '#475569', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          background: '#FFFFFF',
                          border: '1px solid #E2E8F0',
                          borderRadius: '10px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="understood" name="Understood" stackId="a" fill="#2563EB" radius={[0, 0, 0, 0]} />
                      <Bar dataKey="needsHelp" name="Needs Explanation" stackId="a" fill="#A78BFA" />
                      <Bar dataKey="misconception" name="Misconception" stackId="a" fill="#DC2626" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Judge Demonstration Access */}
        <section id="demo" className="max-w-7xl mx-auto px-6 py-16">
          <div className="max-w-2xl mb-10">
            <p className="text-sm font-medium text-[#2563EB] mb-2">Role-Based Access & Judge Demonstration Mode</p>
            <h2 className="font-display font-bold text-3xl text-[#0F172A] tracking-tight">
              Explore every perspective instantly.
            </h2>
            <p className="text-[15px] text-[#475569] mt-2.5">
              Launch any role below with realistic sample classrooms, assessments, and AI-ready tools—no developer setup or configuration needed. Sample records are clearly labeled apart from live Gemini AI output.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <button
              type="button"
              onClick={() => enterDemoMode('student')}
              className="text-left bg-white border border-[#E2E8F0] hover:border-[#2563EB] rounded-2xl p-6 transition-colors flex flex-col cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center mb-4">
                <BookOpen className="w-5 h-5" />
              </div>
              <h3 className="font-display font-semibold text-lg text-[#0F172A]">Student Demo</h3>
              <p className="text-sm text-[#475569] mt-1.5 leading-relaxed mb-5">
                Join Physics 201, complete a 10-minute concept check with optional anonymity, submit private doubts, and view your understanding profile.
              </p>
              <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB]">
                Enter Student Workspace <ArrowRight className="w-4 h-4" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => enterDemoMode('teacher')}
              className="text-left bg-white border border-[#E2E8F0] hover:border-[#6D5BD0] rounded-2xl p-6 transition-colors flex flex-col cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-[#F3F1FC] text-[#6D5BD0] flex items-center justify-center mb-4">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="font-display font-semibold text-lg text-[#0F172A]">Teacher Demo</h3>
              <p className="text-sm text-[#475569] mt-1.5 leading-relaxed mb-5">
                Inspect two sample classrooms, run live Gemini AI Common Doubt Intelligence, post new quizzes, and review visual teaching recommendations.
              </p>
              <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-[#6D5BD0]">
                Enter Teacher Workspace <ArrowRight className="w-4 h-4" />
              </span>
            </button>

            <button
              type="button"
              onClick={() => enterDemoMode('independent')}
              className="text-left bg-white border border-[#E2E8F0] hover:border-[#2563EB] rounded-2xl p-6 transition-colors flex flex-col cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center mb-4">
                <Compass className="w-5 h-5" />
              </div>
              <h3 className="font-display font-semibold text-lg text-[#0F172A]">Independent Learner Demo</h3>
              <p className="text-sm text-[#475569] mt-1.5 leading-relaxed mb-5">
                Generate topic-based assessments without joining a classroom, consult the AI Study Assistant, and manage notes, saved questions, and plans.
              </p>
              <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB]">
                Enter Independent Workspace <ArrowRight className="w-4 h-4" />
              </span>
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <div className="flex items-center gap-3">
            <ClassConnectLogo size="sm" />
            <span aria-hidden="true">·</span>
            <span>Understand Yourself. Improve Together.</span>
          </div>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => openAuthModal('login')} className="hover:text-[#0F172A] cursor-pointer">
              Sign In
            </button>
            <button type="button" onClick={() => openAuthModal('register')} className="hover:text-[#0F172A] cursor-pointer">
              Create Account
            </button>
            <span>© 2026 ClassConnect</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
