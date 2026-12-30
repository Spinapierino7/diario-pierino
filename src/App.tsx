import React, { useState } from 'react';
import { AppProvider, useApp } from './store/AppContext';
import { Layout } from './components/Layout';
import { PinLock } from './components/PinLock';
import { HomeView } from './views/HomeView';
import { TasksView } from './views/TasksView';
import { CalendarView } from './views/CalendarView';
import { WorkView } from './views/WorkView';
import { AcademicView } from './views/AcademicView';
import { RoadmapsView } from './views/RoadmapsView';
import { HabitsView } from './views/HabitsView';
import { FinanceView } from './views/FinanceView';
import { GoalsView, PersonalView } from './views/GoalsAndPersonalViews';
import { AIView } from './views/AIView';
import { MailView } from './views/MailView';
import { SettingsView } from './views/SettingsView';

const DiarioShell: React.FC = () => {
  const { state, activeSection, toast } = useApp();
  const [unlocked, setUnlocked] = useState(false);

  if (state.settings.pinEnabled && state.settings.pinHash && !unlocked) {
    return (
      <PinLock
        pinHash={state.settings.pinHash}
        projectTitle={state.settings.projectTitle}
        onUnlock={() => setUnlocked(true)}
      />
    );
  }

  const renderView = () => {
    switch (activeSection) {
      case 'home':
        return <HomeView />;
      case 'tasks':
        return <TasksView />;
      case 'calendar':
        return <CalendarView />;
      case 'work':
        return <WorkView />;
      case 'academic':
        return <AcademicView />;
      case 'roadmaps':
        return <RoadmapsView />;
      case 'habits':
        return <HabitsView />;
      case 'finance':
        return <FinanceView />;
      case 'goals':
        return <GoalsView />;
      case 'personal':
        return <PersonalView />;
      case 'ai':
        return <AIView />;
      case 'mail':
        return <MailView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <HomeView />;
    }
  };

  return (
    <Layout>
      {renderView()}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-accent text-surface dark:text-[#120f0c] text-xs font-medium shadow-paper-lg animate-page">
          {toast}
        </div>
      )}
    </Layout>
  );
};

export function App() {
  return (
    <AppProvider>
      <DiarioShell />
    </AppProvider>
  );
}

export default App;
