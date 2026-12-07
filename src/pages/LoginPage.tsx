import React, { useState } from 'react';
import { Activity, Lock, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { Card } from '../components/ui';

const DEMO_ACCOUNTS = [
  { label: 'Administrator', username: 'admin', pass: 'AdminOps!2026', desc: 'Full control + memory reset + approvals' },
  { label: 'Operator', username: 'operator', pass: 'OperatorOps!2026', desc: 'Ingest, investigate, upload docs & approve' },
  { label: 'Viewer', username: 'viewer', pass: 'ViewerOps!2026', desc: 'Read-only command center & audit inspection' },
];

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('AdminOps!2026');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5EFE6] flex items-center justify-center p-6">
      <div className="max-w-md w-full space-y-6">
        <div className="text-center">
          <div className="mx-auto w-12 h-12 rounded-xl bg-[#4A3028] text-[#FFFDF9] flex items-center justify-center shadow-md">
            <Activity className="w-6 h-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-[#2C1E1A]">
            Enterprise Autonomous AI Operations
          </h1>
          <p className="mt-1 text-sm text-[#806F63]">
            Google ADK Multi-Agent Incident Investigation & In-Memory RAG Platform
          </p>
        </div>

        <Card className="p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#806F63] mb-1.5">
                Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#A58D79] absolute left-3 top-3" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DED0C0] bg-[#FAF5EE] text-sm text-[#30231F] focus:outline-none focus:ring-2 focus:ring-[#765545]"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#806F63] mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#A58D79] absolute left-3 top-3" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#DED0C0] bg-[#FAF5EE] text-sm text-[#30231F] focus:outline-none focus:ring-2 focus:ring-[#765545]"
                  required
                />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-[#F7E8E6] border border-[#E3BDB9] text-xs text-[#9B3B36]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-lg bg-[#4A3028] hover:bg-[#2C1E1A] text-[#FFFDF9] text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {submitting ? 'Authenticating...' : 'Sign In to Operations Center'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#DED0C0]">
            <p className="text-xs font-semibold text-[#765545] flex items-center gap-1.5 mb-2.5">
              <ShieldCheck className="w-4 h-4" />
              RBAC Demo Credentials (Click to Autofill)
            </p>
            <div className="space-y-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.username}
                  type="button"
                  onClick={() => {
                    setUsername(acc.username);
                    setPassword(acc.pass);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg bg-[#FAF5EE] hover:bg-[#EAE0D2] border border-[#DED0C0] transition-colors flex items-center justify-between"
                >
                  <div>
                    <span className="text-xs font-semibold text-[#2C1E1A]">{acc.label}</span>
                    <p className="text-[11px] text-[#806F63]">{acc.desc}</p>
                  </div>
                  <code className="text-[11px] font-mono text-[#765545]">{acc.username}</code>
                </button>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
