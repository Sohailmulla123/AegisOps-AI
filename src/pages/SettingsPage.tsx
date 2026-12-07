import React, { useEffect, useState } from 'react';
import { AlertTriangle, Database, RefreshCw, Settings } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useOps } from '../contexts/OpsContext';
import { opsApi } from '../services/api';
import { Card } from '../components/ui';

export const SettingsPage: React.FC = () => {
  const { token, user } = useAuth();
  const { metrics, refreshAll, pushToast } = useOps();
  const [runtime, setRuntime] = useState<Record<string, unknown> | null>(null);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    if (!token) return;
    opsApi
      .getRuntimeSettings(token)
      .then(setRuntime)
      .catch(() => setRuntime(null));
  }, [token, metrics]);

  const handleReset = async () => {
    if (!token || user?.role !== 'Administrator') return;
    setResetting(true);
    try {
      await opsApi.resetMemory(token);
      await refreshAll();
      pushToast({
        kind: 'info',
        title: 'Volatile Memory Reset',
        message: 'In-memory state cleared and baseline enterprise runbooks re-indexed.',
      });
    } catch (err) {
      pushToast({
        kind: 'error',
        title: 'Reset Denied',
        message: err instanceof Error ? err.message : 'Unable to reset state.',
      });
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#2C1E1A]">Platform Settings & Memory Diagnostics</h2>
        <p className="text-xs text-[#806F63] mt-0.5">
          Inspect Google ADK configuration, embedding backend, and database-free in-memory retention policies.
        </p>
      </div>

      <Card className="p-5 bg-[#F9EDE3]/60 border-[#E7C6AC]">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#B85D2A] shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-[#2C1E1A]">
              Strict Zero-Database Volatile Architecture Warning
            </h3>
            <p className="text-xs text-[#4A3028] mt-1">
              {metrics?.memory_stats.persistence_warning ||
                'All incidents, tickets, documents, vectors, and audit logs reside strictly in Python in-memory dictionaries and NumPy arrays and reset upon server restart.'}
            </p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[#2C1E1A] flex items-center gap-2">
            <Settings className="w-4 h-4 text-[#765545]" />
            AI & RAG Runtime Configuration
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-[#EAE0D2]">
              <span className="text-[#806F63]">ADK Execution Mode</span>
              <span className="font-mono font-semibold text-[#2C1E1A]">
                {String(runtime?.ai_execution_mode || metrics?.ai_execution_mode || 'deterministic')}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#EAE0D2]">
              <span className="text-[#806F63]">Configured Gemini Model</span>
              <span className="font-mono">{String(runtime?.gemini_model || 'gemini-2.5-flash')}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#EAE0D2]">
              <span className="text-[#806F63]">Gemini API Key Present</span>
              <span className="font-mono">{runtime?.gemini_key_configured ? 'Yes (Live)' : 'No (Demo ADK LLM)'}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#EAE0D2]">
              <span className="text-[#806F63]">Embedding Backend</span>
              <span className="font-mono">{String(runtime?.embedding_backend || '—')}</span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-[#806F63]">Chunking Policy</span>
              <span className="font-mono">
                {String(runtime?.rag_chunk_size || 600)} chars / {String(runtime?.rag_chunk_overlap || 100)} overlap
              </span>
            </div>
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[#2C1E1A] flex items-center gap-2">
            <Database className="w-4 h-4 text-[#765545]" />
            In-Memory Footprint & Retention Caps
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1 border-b border-[#EAE0D2]">
              <span className="text-[#806F63]">Estimated Footprint</span>
              <span className="font-mono font-semibold">
                {metrics?.memory_stats.estimated_memory_mb ?? 0} MB
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#EAE0D2]">
              <span className="text-[#806F63]">Incidents / Cap</span>
              <span className="font-mono">
                {metrics?.memory_stats.incidents_count ?? 0} /{' '}
                {metrics?.memory_stats.retention_limits.max_incidents_in_memory ?? 500}
              </span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#EAE0D2]">
              <span className="text-[#806F63]">Indexed Vector Chunks</span>
              <span className="font-mono">{metrics?.memory_stats.vector_chunks_count ?? 0}</span>
            </div>
            <div className="flex justify-between py-1 border-b border-[#EAE0D2]">
              <span className="text-[#806F63]">Audit / Replay Events</span>
              <span className="font-mono">
                {metrics?.memory_stats.audit_events_count ?? 0} / {metrics?.memory_stats.replay_events_count ?? 0}
              </span>
            </div>
            <div className="flex justify-between py-1">
              <span className="text-[#806F63]">Connected WebSocket Clients</span>
              <span className="font-mono">{metrics?.memory_stats.active_ws_clients ?? 0}</span>
            </div>
          </div>

          <div className="pt-3">
            <button
              onClick={handleReset}
              disabled={user?.role !== 'Administrator' || resetting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#9B3B36] hover:bg-[#7C2E2A] text-[#FFFDF9] text-xs font-semibold disabled:opacity-40"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
              {resetting ? 'Resetting...' : 'Reset Volatile Memory (Admin Only)'}
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
};
