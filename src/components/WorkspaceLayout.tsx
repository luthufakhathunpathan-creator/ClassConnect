import React, { useState } from 'react';
import {
  LayoutDashboard,
  BookOpen,
  Users,
  Sparkles,
  UserCircle,
  MessageSquare,
  Bot,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ClassConnectLogo } from './LandingPage';
import type { AppView, UserRole } from '../types';

const NAV_ITEMS: {
  id: AppView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  hideFor?: UserRole[];
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'personal', label: 'Personal Learning', icon: BookOpen },
  { id: 'classrooms', label: 'Classrooms', icon: Users, hideFor: ['independent'] },
  { id: 'intelligence', label: 'Doubt Intelligence', icon: Sparkles },
  { id: 'profile', label: 'Understanding Profile', icon: UserCircle },
  { id: 'community', label: 'Community Connect', icon: MessageSquare },
  { id: 'assistant', label: 'AI Study Assistant', icon: Bot },
];

const VIEW_TITLES: Record<AppView, string> = {
  landing: 'Welcome',
  overview: 'Overview',
  personal: 'Personal Learning',
  classrooms: 'Classrooms',
  intelligence: 'AI Common Doubt Intelligence',
  profile: 'Personal Understanding Profile',
  community: 'Community Connect',
  assistant: 'AI Study Assistant',
};

const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student',
  teacher: 'Teacher',
  independent: 'Independent Learner',
};

export function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const { user, isDemoMode, activeView, setActiveView, logout, enterDemoMode } = useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);

  if (!user) return null;

  const visibleItems = NAV_ITEMS.filter((item) => !item.hideFor?.includes(user.role));

  const handleNav = (id: AppView) => {
    setActiveView(id);
    setDrawerOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-[#E2E8F0]">
      <div className="h-16 px-5 flex items-center border-b border-[#E2E8F0]">
        <button
          type="button"
          onClick={() => handleNav('overview')}
          className="cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2563EB] rounded-lg"
        >
          <ClassConnectLogo size="sm" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                  : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#2563EB]' : 'text-[#64748B]'}`} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#E2E8F0] space-y-3">
        {isDemoMode && (
          <div className="p-3 rounded-lg bg-[#F3F1FC] border border-[#E4DEF7]">
            <p className="text-[11px] font-medium text-[#5B46C2] mb-2">
              Demo Mode · Switch Role
            </p>
            <div className="grid grid-cols-3 gap-1">
              {(['student', 'teacher', 'independent'] as UserRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => enterDemoMode(r)}
                  className={`py-1 px-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer capitalize ${
                    user.role === r
                      ? 'bg-white text-[#0F172A] shadow-sm'
                      : 'text-[#5B46C2] hover:bg-white/60'
                  }`}
                >
                  {r === 'independent' ? 'Solo' : r}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 px-1">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#0F172A] truncate">{user.displayName}</p>
            <p className="text-xs text-[#64748B] truncate">{ROLE_LABELS[user.role]}</p>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Sign out"
            className="p-2 rounded-lg text-[#64748B] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer shrink-0"
            aria-label="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[252px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[264px] h-full shadow-xl relative z-10">{sidebarContent}</div>
          <button
            type="button"
            className="flex-1 bg-[#0F172A]/40"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation"
          />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-[#E2E8F0] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              className="lg:hidden p-2 rounded-lg text-[#475569] hover:bg-[#F1F5F9] shrink-0"
              aria-label="Toggle navigation"
            >
              {drawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#64748B] hidden sm:inline whitespace-nowrap">ClassConnect</span>
              <span className="text-[#CBD5E1] hidden sm:inline" aria-hidden="true">/</span>
              <h1 className="font-display font-semibold text-[#0F172A] truncate">
                {VIEW_TITLES[activeView]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#64748B] shrink-0 whitespace-nowrap">
            <span className="hidden sm:inline">
              {isDemoMode ? 'Judge Demo · Sample Data' : 'Firestore · Synced'}
            </span>
            <button
              type="button"
              onClick={() => setActiveView('assistant')}
              className="px-3.5 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              Ask AI Assistant
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
