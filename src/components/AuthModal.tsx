import React, { useState } from 'react';
import { X, ArrowRight, GraduationCap, Users, Compass, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { UserRole } from '../types';

const ROLE_OPTIONS: {
  id: UserRole;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'student',
    title: 'Student',
    subtitle: 'Join classrooms, submit anonymous doubts, and track personal understanding.',
    icon: GraduationCap,
  },
  {
    id: 'teacher',
    title: 'Teacher',
    subtitle: 'Run 10-minute concept checks and uncover classroom-wide misconceptions.',
    icon: Users,
  },
  {
    id: 'independent',
    title: 'Independent Learner',
    subtitle: 'Master any subject solo with AI assessments, notes, and revision plans.',
    icon: Compass,
  },
];

export function AuthModal() {
  const {
    authModalOpen,
    authModalTab,
    closeAuthModal,
    pendingRole,
    setPendingRole,
    loginWithGoogle,
    enterDemoMode,
  } = useApp();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!authModalOpen) return null;

  const handleGoogleAuth = async () => {
    setBusy(true);
    setError('');
    try {
      await loginWithGoogle(pendingRole);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in was cancelled or blocked.';
      setError(msg.includes('popup-closed') ? 'Sign-in window closed. Try again or launch Judge Demo access.' : msg);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/40 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="bg-white border border-[#E2E8F0] rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-xl relative">
        <button
          onClick={closeAuthModal}
          className="absolute top-5 right-5 p-2 rounded-lg text-[#64748B] hover:text-[#0F172A] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
          aria-label="Close dialog"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-6">
          <p className="text-xs font-medium text-[#6D5BD0] mb-1.5">
            {authModalTab === 'register' ? 'Create Your Account' : 'Welcome Back'}
          </p>
          <h2 id="auth-modal-title" className="font-display font-bold text-2xl text-[#0F172A] tracking-tight">
            {authModalTab === 'register' ? 'Choose how you learn on ClassConnect' : 'Sign in to ClassConnect'}
          </h2>
          <p className="text-sm text-[#475569] mt-1.5">
            Select your role to personalize your workspace. Switch anytime in settings.
          </p>
        </div>

        <div className="space-y-2.5 mb-6">
          {ROLE_OPTIONS.map((role) => {
            const Icon = role.icon;
            const active = pendingRole === role.id;
            return (
              <button
                key={role.id}
                type="button"
                onClick={() => setPendingRole(role.id)}
                className={`w-full text-left flex items-start gap-3.5 p-3.5 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#2563EB] bg-[#EFF6FF]/70'
                    : 'border-[#E2E8F0] hover:border-[#CBD5E1] bg-white'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                    active ? 'bg-[#2563EB] text-white' : 'bg-[#F1F5F9] text-[#475569]'
                  }`}
                >
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#0F172A]">{role.title}</div>
                  <div className="text-xs text-[#475569] leading-relaxed mt-0.5">{role.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2.5 p-3 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#B91C1C]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleAuth}
          disabled={busy}
          className="w-full py-3 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>{busy ? 'Connecting to Firebase...' : 'Continue with Google'}</span>
          {!busy && <ArrowRight className="w-4 h-4" />}
        </button>

        <div className="mt-5 pt-5 border-t border-[#E2E8F0]">
          <div className="text-xs text-[#64748B] mb-2.5 text-center">
            Hackathon Evaluation · No setup required
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => enterDemoMode('student')}
              className="py-2 px-2.5 rounded-lg border border-[#E2E8F0] hover:border-[#2563EB] hover:bg-[#EFF6FF]/60 text-xs font-medium text-[#0F172A] transition-colors cursor-pointer whitespace-nowrap"
            >
              Student Demo
            </button>
            <button
              type="button"
              onClick={() => enterDemoMode('teacher')}
              className="py-2 px-2.5 rounded-lg border border-[#E2E8F0] hover:border-[#6D5BD0] hover:bg-[#F3F1FC] text-xs font-medium text-[#0F172A] transition-colors cursor-pointer whitespace-nowrap"
            >
              Teacher Demo
            </button>
            <button
              type="button"
              onClick={() => enterDemoMode('independent')}
              className="py-2 px-2.5 rounded-lg border border-[#E2E8F0] hover:border-[#2563EB] hover:bg-[#EFF6FF]/60 text-xs font-medium text-[#0F172A] transition-colors cursor-pointer whitespace-nowrap"
            >
              Solo Demo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
