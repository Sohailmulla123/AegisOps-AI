import React, { useState } from 'react';
import { BookOpen, FileText, Search, Upload } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useOps } from '../contexts/OpsContext';
import { opsApi } from '../services/api';
import type { RetrievalResponse } from '../types/ops';
import { Card, EmptyState, StatusBadge } from '../components/ui';

export const KnowledgeIntelligencePage: React.FC = () => {
  const { token, hasPermission } = useAuth();
  const { documents, embeddingBackend, pushToast, refreshAll } = useOps();
  const canWrite = hasPermission('documents:write');

  const [file, setFile] = useState<File | null>(null);
  const [serviceTag, setServiceTag] = useState('payment-service');
  const [category, setCategory] = useState('runbook');
  const [uploading, setUploading] = useState(false);

  const [query, setQuery] = useState('How to recover from payment-service HikariPool exhaustion?');
  const [serviceFilter, setServiceFilter] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<RetrievalResponse | null>(null);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !file || !canWrite) return;
    setUploading(true);
    try {
      const rec = await opsApi.uploadDocument(token, file, serviceTag, category);
      await refreshAll();
      if (rec.status === 'indexed') {
        pushToast({
          kind: 'success',
          title: 'Document Indexed',
          message: `'${rec.filename}' split into ${rec.chunk_count} searchable vector chunks.`,
        });
      } else {
        pushToast({
          kind: 'error',
          title: 'Document Processing Failed',
          message: rec.error_message || 'Malformed document.',
        });
      }
      setFile(null);
    } catch (err) {
      pushToast({
        kind: 'error',
        title: 'Upload Failed',
        message: err instanceof Error ? err.message : 'Unable to upload file.',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !query.trim()) return;
    setSearching(true);
    try {
      const res = await opsApi.searchKnowledge(token, query, 5, serviceFilter || undefined);
      setSearchResult(res);
    } catch (err) {
      pushToast({
        kind: 'error',
        title: 'Search Error',
        message: err instanceof Error ? err.message : 'Semantic retrieval failed.',
      });
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#2C1E1A]">Custom RAG Knowledge Intelligence</h2>
          <p className="text-xs text-[#806F63] mt-0.5">
            In-memory NumPy cosine similarity index (no vector DB). Newly uploaded docs become searchable immediately.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full bg-[#EAE0D2] text-[#4A3028] border border-[#DED0C0] text-xs font-mono">
          Embedder: {embeddingBackend || 'initializing...'}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload Form */}
        <Card className="p-5 lg:col-span-1">
          <h3 className="text-sm font-semibold text-[#2C1E1A] flex items-center gap-2 mb-3">
            <Upload className="w-4 h-4 text-[#765545]" />
            Upload Technical Runbook
          </h3>
          <form onSubmit={handleUpload} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#806F63] mb-1">
                Document (.pdf, .txt, .log, .md)
              </label>
              <input
                type="file"
                accept=".pdf,.txt,.log,.md"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-[#4A3028] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-[#EAE0D2] file:text-[#4A3028] file:font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#806F63] mb-1">Service Metadata Tag</label>
              <input
                type="text"
                value={serviceTag}
                onChange={(e) => setServiceTag(e.target.value)}
                placeholder="e.g. payment-service"
                className="w-full px-3 py-2 rounded-lg border border-[#DED0C0] bg-[#FAF5EE] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#806F63] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#DED0C0] bg-[#FAF5EE] text-xs"
              >
                <option value="runbook">Runbook</option>
                <option value="playbook">Playbook</option>
                <option value="policy">Operational Policy</option>
                <option value="postmortem">Postmortem</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={!canWrite || !file || uploading}
              className="w-full py-2 rounded-lg bg-[#4A3028] hover:bg-[#2C1E1A] text-[#FFFDF9] text-xs font-semibold disabled:opacity-50"
            >
              {uploading ? 'Chunking & Indexing...' : 'Extract, Embed & Index'}
            </button>
          </form>
        </Card>

        {/* Semantic Search & Source Citations */}
        <Card className="p-5 lg:col-span-2 space-y-4">
          <h3 className="text-sm font-semibold text-[#2C1E1A] flex items-center gap-2">
            <Search className="w-4 h-4 text-[#765545]" />
            Semantic Retrieval & Citation Explorer
          </h3>
          <form onSubmit={handleSearch} className="flex flex-wrap gap-2.5">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask troubleshooting question..."
              className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-[#DED0C0] bg-[#FAF5EE] text-xs"
            />
            <input
              type="text"
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              placeholder="Service filter (optional)"
              className="w-44 px-3 py-2 rounded-lg border border-[#DED0C0] bg-[#FAF5EE] text-xs"
            />
            <button
              type="submit"
              disabled={searching}
              className="px-4 py-2 rounded-lg bg-[#4A3028] hover:bg-[#2C1E1A] text-[#FFFDF9] text-xs font-semibold"
            >
              {searching ? 'Searching...' : 'Retrieve'}
            </button>
          </form>

          {searchResult && (
            <div className="space-y-3">
              {searchResult.missing_knowledge_notice && (
                <div className="p-3 rounded-lg bg-[#F8F1DF] border border-[#E3D1A3] text-xs text-[#946A22]">
                  {searchResult.missing_knowledge_notice}
                </div>
              )}
              {searchResult.hits.map((hit) => (
                <div
                  key={hit.chunk_id}
                  className="p-3.5 rounded-lg bg-[#FAF5EE] border border-[#DED0C0] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#4A3028]">{hit.citation}</span>
                    <span className="text-[11px] font-mono text-[#765545]">
                      {hit.metadata.service || 'global'} · {hit.metadata.category}
                    </span>
                  </div>
                  <p className="text-xs text-[#30231F] whitespace-pre-wrap">{hit.content}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Indexed Document Registry */}
      <Card className="p-5">
        <h3 className="text-sm font-semibold text-[#2C1E1A] mb-3 flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#765545]" />
          Indexed Knowledge Documents ({documents.length})
        </h3>
        {documents.length === 0 ? (
          <EmptyState
            icon={<FileText className="w-5 h-5" />}
            title="No Documents Uploaded"
            description="Upload technical runbooks (.md, .txt, .log, .pdf) to build your in-memory vector knowledge base."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#DED0C0] text-[11px] uppercase tracking-wider text-[#806F63]">
                  <th className="py-2 px-3">Document</th>
                  <th className="py-2 px-3">Type</th>
                  <th className="py-2 px-3">Service Tag</th>
                  <th className="py-2 px-3">Category</th>
                  <th className="py-2 px-3">Chunks</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3">Uploaded By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE0D2] text-xs">
                {documents.map((doc) => (
                  <tr key={doc.document_id} className="hover:bg-[#FAF5EE]">
                    <td className="py-2.5 px-3 font-medium text-[#2C1E1A]">
                      {doc.filename}
                      {doc.error_message && (
                        <p className="text-[11px] text-[#9B3B36] mt-0.5">{doc.error_message}</p>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-mono uppercase text-[#806F63]">{doc.file_type}</td>
                    <td className="py-2.5 px-3 font-mono text-[#4A3028]">{doc.service_tag || 'all'}</td>
                    <td className="py-2.5 px-3">{doc.category}</td>
                    <td className="py-2.5 px-3 font-mono">{doc.chunk_count}</td>
                    <td className="py-2.5 px-3">
                      <StatusBadge status={doc.status} />
                    </td>
                    <td className="py-2.5 px-3 text-[#806F63]">{doc.uploaded_by}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
};
