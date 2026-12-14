import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  Wrench,
  ShieldAlert,
  Play,
  FileSearch
} from 'lucide-react';
import { FilterTabs } from './FilterTabs';
import { EmptyState } from './EmptyState';

const SEVERITY_BADGE = {
  High: 'border-[#F43F5E]/30 bg-[#F43F5E]/10 text-[#FDA4AF]',
  Medium: 'border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#FCD34D]',
  Low: 'border-[#6366F1]/30 bg-[#6366F1]/10 text-[#A5B4FC]'
};

export function ComplianceTable({
  activeScan,
  selectedTarget,
  isScanning,
  onRunScan,
  onViewFix
}) {
  const [activeTab, setActiveTab] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const results = useMemo(() => activeScan?.results || [], [activeScan]);

  const counts = useMemo(
    () => ({
      ALL: results.length,
      'ISO 27001:2022': results.filter((r) => r.framework === 'ISO 27001:2022').length,
      DPDPA: results.filter((r) => r.framework === 'DPDPA').length,
      FAILED: results.filter((r) => r.status === 'FAIL').length
    }),
    [results]
  );

  const filteredResults = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return results.filter((item) => {
      if (activeTab === 'ISO 27001:2022' && item.framework !== 'ISO 27001:2022') {
        return false;
      }
      if (activeTab === 'DPDPA' && item.framework !== 'DPDPA') {
        return false;
      }
      if (activeTab === 'FAILED' && item.status !== 'FAIL') {
        return false;
      }

      if (!query) return true;

      return (
        item.controlId?.toLowerCase().includes(query) ||
        item.title?.toLowerCase().includes(query) ||
        item.framework?.toLowerCase().includes(query) ||
        item.evidence?.toLowerCase().includes(query)
      );
    });
  }, [results, activeTab, searchQuery]);

  if (!selectedTarget) {
    return (
      <section className="rounded-xl border border-[#1E293B] bg-[#111827] p-6">
        <EmptyState
          icon={FileSearch}
          title="No target selected"
          description="Select or add a target from the left panel to inspect compliance control results."
        />
      </section>
    );
  }

  if (!activeScan) {
    return (
      <section className="rounded-xl border border-[#1E293B] bg-[#111827] p-6">
        <EmptyState
          icon={ShieldAlert}
          title={`No audits executed yet for ${selectedTarget.name}`}
          description="Run an automated compliance scan to inspect live HTTP/TLS headers, certificate validity, CORS posture, and sensitive path exposure."
          action={
            <button
              type="button"
              onClick={() => onRunScan(selectedTarget._id)}
              disabled={isScanning}
              className="inline-flex items-center gap-2 rounded-lg bg-[#6366F1] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#5558E6] disabled:opacity-60"
            >
              <Play className="h-3.5 w-3.5" />
              <span>{isScanning ? 'Running Audit...' : 'Run Initial Audit'}</span>
            </button>
          }
        />
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-[#1E293B] bg-[#111827] p-5">
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-[#F8FAFC]">
            Compliance Controls Assessment
          </h2>
          <p className="text-xs text-[#94A3B8]">
            Technical verification across ISO 27001:2022 and India DPDPA controls
          </p>
        </div>
      </div>

      <FilterTabs
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        counts={counts}
      />

      <div className="mt-4">
        {filteredResults.length === 0 ? (
          <EmptyState
            icon={FileSearch}
            title="No matching compliance controls"
            description="Adjust your active framework filter or search query to view control results."
            action={
              <button
                type="button"
                onClick={() => {
                  setActiveTab('ALL');
                  setSearchQuery('');
                }}
                className="rounded-lg border border-[#1E293B] bg-[#0B1120] px-3 py-1.5 text-xs font-medium text-[#F8FAFC] hover:border-[#6366F1]/50"
              >
                Reset Filters
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-[#1E293B]">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#1E293B] bg-[#0B1120] text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  <th className="px-4 py-3">Control ID</th>
                  <th className="px-4 py-3">Framework</th>
                  <th className="px-4 py-3">Security Rule</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Captured Technical Evidence</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B] text-xs">
                {filteredResults.map((row) => {
                  const isPass = row.status === 'PASS';

                  return (
                    <tr
                      key={row.controlId}
                      className="transition-colors hover:bg-[#0B1120]/60"
                    >
                      <td className="whitespace-nowrap px-4 py-3.5 font-mono font-semibold text-[#F8FAFC]">
                        {row.controlId}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span className="rounded border border-[#1E293B] bg-[#0B1120] px-2 py-0.5 text-[11px] font-medium text-[#94A3B8]">
                          {row.framework}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-[#F8FAFC]">
                        {row.title}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <span
                          className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
                            SEVERITY_BADGE[row.severity] || SEVERITY_BADGE.Medium
                          }`}
                        >
                          {row.severity}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        {isPass ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#10B981]">
                            <CheckCircle2 className="h-3 w-3" />
                            PASS
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#F43F5E]/30 bg-[#F43F5E]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#F43F5E]">
                            <XCircle className="h-3 w-3" />
                            FAIL
                          </span>
                        )}
                      </td>
                      <td className="max-w-md px-4 py-3.5">
                        <pre className="whitespace-pre-wrap break-words rounded-lg border border-[#1E293B] bg-[#0B1120] px-3 py-2 font-mono text-[11px] leading-relaxed text-[#CBD5E1]">
                          {row.evidence}
                        </pre>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => onViewFix(row)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#6366F1]/40 bg-[#6366F1]/10 px-3 py-1.5 text-xs font-medium text-[#A5B4FC] transition-colors hover:bg-[#6366F1]/25 hover:text-white"
                        >
                          <Wrench className="h-3.5 w-3.5" />
                          <span>View Fix</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
