import React from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Bot,
  CheckSquare,
  Cpu,
  Database,
  History,
  LayoutDashboard,
  LogOut,
  MessageSquareText,
  Network,
  Radio,
  RotateCcw,
  Settings,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useOps } from '../contexts/OpsContext';
import { ToastStack } from '../components/ui';

export type NavKey =
  | 'overview'
  | 'incidents'
  | 'investigation'
  | 'explain'
  | 'knowledge'
  | 'dependencies'
  | 'resolution'
  | 'agents'
  | 'replay'
  | 'audit'
  | 'settings';

export const NAV_ITEMS: Array<{ key: NavKey; label: string; icon: React.ReactNode }> = [
  { key: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
  { key: 'incidents', label: 'Live Incidents', icon: <ShieldAlert className="w-4 h-4" /> },
  { key: 'investigation', label: 'AI Investigation', icon: <Cpu className="w-4 h-4" /> },
  { key: 'explain', label: 'Explain My Operations', icon: <MessageSquareText className="w-4 h-4" /> },
  { key: 'knowledge', label: 'Knowledge Intelligence', icon: <BookOpen className="w-4 h-4" /> },
  { key: 'dependencies', label: 'Service Dependencies', icon: <Network className="w-4 h-4" /> },
  { key: 'resolution', label: 'Resolution Center', icon: <CheckSquare className="w-4 h-4" /> },
  { key: 'agents', label: 'Agent Activity', icon: <Bot className="w-4 h-4" /> },
  { key: 'replay', label: 'Incident Replay', icon: <RotateCcw className="w-4 h-4" /> },
  { key: 'audit', label: 'Audit Timeline', icon: <History className="w-4 h-4" /> },
  { key: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
];

export const AppShell: React.FC<{
  activeNav: NavKey;
  onSelectNav: (key: NavKey) => void;
  children: React.ReactNode;
}> = ({ activeNav, onSelectNav, children }) => {
  const { user, logout } = useAuth();
  const { wsConnected, metrics, approvals, toasts, dismissToast } = useOps();

  const pendingApprovals = approvals.filter(
    (a) => a.status === 'pending' || a.status === 'changes_requested',
  ).length;

  return (
    <div className="min-h-screen flex bg-[#F5EFE6] text-[#30231F]">
      {/* Warm Espresso Sidebar */}
      <aside className="w-64 shrink-0 bg-[#2C1E1A] text-[#F5EFE6] flex flex-col border-r border-[#4A3028]">
        <div className="px-5 py-5 border-b border-[#4A3028]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#4A3028] border border-[#765545] flex items-center justify-center text-[#F5EFE6]">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight text-[#FFFDF9] leading-tight">
                AegisOps AI
              </h1>
              <p className="text-[11px] text-[#A58D79]">Autonomous Enterprise Ops</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const active = activeNav === item.key;
            return (
              <button
                key={item.key}
                onClick={() => onSelectNav(item.key)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#4A3028] text-[#FFFDF9] shadow-sm border border-[#765545]/60'
                    : 'text-[#EAE0D2]/80 hover:bg-[#4A3028]/50 hover:text-[#FFFDF9]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.key === 'resolution' && pendingApprovals > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#B85D2A] text-[#FFFDF9]">
                    {pendingApprovals}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* User & Role Footer */}
        <div className="p-4 border-t border-[#4A3028] bg-[#241815]">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#FFFDF9] truncate">{user?.full_name}</p>
              <p className="text-[11px] text-[#A58D79]">{user?.role}</p>
            </div>
            <button
              onClick={logout}
              title="Sign out"
              className="p-2 rounded-lg text-[#A58D79] hover:text-[#FFFDF9] hover:bg-[#4A3028] transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Status & Volatile-Memory Notice Bar */}
        <header className="bg-[#FFFDF9] border-b border-[#DED0C0] px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-[#EAE0D2] text-[#4A3028] border border-[#DED0C0]">
              <Database className="w-3.5 h-3.5" />
              In-Memory Engine (Zero DB)
            </span>
            <span className="hidden md:inline-flex items-center gap-1.5 text-xs text-[#806F63]">
              <AlertTriangle className="w-3.5 h-3.5 text-[#B85D2A]" />
              Volatile runtime state resets on server restart.
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs text-[#806F63] hidden sm:inline">
              ADK Mode:{' '}
              <strong className="text-[#4A3028]">
                {metrics?.ai_execution_mode || 'deterministic'}
              </strong>
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
                wsConnected
                  ? 'bg-[#E7F0E9] text-[#3F6E4C] border-[#BDD6C3]'
                  : 'bg-[#F7E8E6] text-[#9B3B36] border-[#E3BDB9]'
              }`}
            >
              <Radio className={`w-3.5 h-3.5 ${wsConnected ? 'animate-pulse' : ''}`} />
              {wsConnected ? 'Live Stream Connected' : 'Stream Reconnecting'}
            </span>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-y-auto">{children}</main>
      </div>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};
