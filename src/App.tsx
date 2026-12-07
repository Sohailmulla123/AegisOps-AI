import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { OpsProvider } from './contexts/OpsContext';
import { AppShell, type NavKey } from './layouts/AppShell';
import { ExplainOperationsPage } from './pages/ExplainOperationsPage';
import { LoginPage } from './pages/LoginPage';
import { OverviewPage } from './pages/OverviewPage';
import { LiveIncidentsPage } from './pages/LiveIncidentsPage';
import { AiInvestigationPage } from './pages/AiInvestigationPage';
import { KnowledgeIntelligencePage } from './pages/KnowledgeIntelligencePage';
import { ServiceDependenciesPage } from './pages/ServiceDependenciesPage';
import { ResolutionCenterPage } from './pages/ResolutionCenterPage';
import { AgentActivityPage } from './pages/AgentActivityPage';
import { IncidentReplayPage } from './pages/IncidentReplayPage';
import { AuditTimelinePage } from './pages/AuditTimelinePage';
import { SettingsPage } from './pages/SettingsPage';

const AuthenticatedWorkspace: React.FC = () => {
  const { user, loading } = useAuth();
  const [activeNav, setActiveNav] = useState<NavKey>('overview');

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F5EFE6] flex items-center justify-center text-sm font-medium text-[#4A3028]">
        Initializing Enterprise Operations Session...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <OpsProvider>
      <AppShell activeNav={activeNav} onSelectNav={setActiveNav}>
        {activeNav === 'overview' && <OverviewPage onNavigate={setActiveNav} />}
        {activeNav === 'incidents' && <LiveIncidentsPage onNavigate={setActiveNav} />}
        {activeNav === 'investigation' && <AiInvestigationPage onNavigate={setActiveNav} />}
        {activeNav === 'explain' && <ExplainOperationsPage onNavigate={setActiveNav} />}
        {activeNav === 'knowledge' && <KnowledgeIntelligencePage />}
        {activeNav === 'dependencies' && <ServiceDependenciesPage />}
        {activeNav === 'resolution' && <ResolutionCenterPage onNavigate={setActiveNav} />}
        {activeNav === 'agents' && <AgentActivityPage />}
        {activeNav === 'replay' && <IncidentReplayPage />}
        {activeNav === 'audit' && <AuditTimelinePage />}
        {activeNav === 'settings' && <SettingsPage />}
      </AppShell>
    </OpsProvider>
  );
};

export function App() {
  return (
    <AuthProvider>
      <AuthenticatedWorkspace />
    </AuthProvider>
  );
}

export default App;
