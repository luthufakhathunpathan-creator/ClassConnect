import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { AuthModal } from './components/AuthModal';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import { OverviewDashboard } from './components/OverviewDashboard';
import { PersonalLearningView } from './components/PersonalLearningView';
import { ClassroomView } from './components/ClassroomView';
import { DoubtIntelligenceView } from './components/DoubtIntelligenceView';
import { UnderstandingProfileView } from './components/UnderstandingProfileView';
import { CommunityConnectView } from './components/CommunityConnectView';
import { AIAssistantView } from './components/AIAssistantView';

function AppRouter() {
  const { user, activeView } = useApp();

  if (!user || activeView === 'landing') {
    return (
      <>
        <LandingPage />
        <AuthModal />
      </>
    );
  }

  return (
    <WorkspaceLayout>
      {activeView === 'overview' && <OverviewDashboard />}
      {activeView === 'personal' && <PersonalLearningView />}
      {activeView === 'classrooms' && <ClassroomView />}
      {activeView === 'intelligence' && <DoubtIntelligenceView />}
      {activeView === 'profile' && <UnderstandingProfileView />}
      {activeView === 'community' && <CommunityConnectView />}
      {activeView === 'assistant' && <AIAssistantView />}
    </WorkspaceLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppRouter />
      </AppProvider>
    </ErrorBoundary>
  );
}
