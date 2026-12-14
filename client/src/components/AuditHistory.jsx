import { History, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { formatTimestamp } from '../utils/formatDate';
import { EmptyState } from './EmptyState';
import { LoadingSpinner } from './LoadingSpinner';

export function AuditHistory({
  history,
  activeScanId,
  loading,
  onSelectScan
}) {
  return (
    <section className="rounded-xl border border-[#1E293B] bg-[#111827] p-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-[#F8FAFC]">Audit History</h2>
          <p className="text-xs text-[#94A3B8]">
            Click any snapshot to inspect historical posture
          </p>
        </div>
        <span className="rounded border border-[#1E293B] bg-[#0B1120] px-2 py-0.5 font-mono text-[11px] text-[#94A3B8]">
          {history.length}
        </span>
      </div>

      <div className="mt-4">
        {loading ? (
          <LoadingSpinner label="Loading scan history..." size="sm" />
        ) : history.length === 0 ? (
          <EmptyState
            icon={History}
            title="No audit snapshots"
            description="Executed scans for the selected target will appear chronologically here."
          />
        ) : (
          <div className="relative space-y-2.5 before:absolute before:bottom-3 before:left-3.5 before:top-3 before:w-px before:bg-[#1E293B]">
            {history.map((item, idx) => {
              const isSelected = item._id === activeScanId;
              const isLatest = idx === 0;
              const score = item.complianceScore;
              const scoreTone =
                score >= 80
                  ? 'text-[#10B981]'
                  : score >= 50
                    ? 'text-[#F59E0B]'
                    : 'text-[#F43F5E]';

              return (
                <button
                  key={item._id}
                  type="button"
                  onClick={() => onSelectScan(item)}
                  className={`relative flex w-full items-start gap-3 rounded-xl border p-3 pl-9 text-left transition-colors ${
                    isSelected
                      ? 'border-[#6366F1] bg-[#0B1120]'
                      : 'border-[#1E293B] bg-[#0B1120]/50 hover:border-[#334155] hover:bg-[#0B1120]'
                  }`}
                >
                  <span
                    className={`absolute left-2.5 top-4 h-2.5 w-2.5 rounded-full border-2 ${
                      isSelected
                        ? 'border-[#6366F1] bg-[#6366F1]'
                        : 'border-[#475569] bg-[#111827]'
                    }`}
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
                        <Clock className="h-3 w-3 shrink-0" />
                        <span className="truncate">
                          {formatTimestamp(item.scannedAt)}
                        </span>
                      </div>
                      {isLatest && (
                        <span className="rounded border border-[#6366F1]/40 bg-[#6366F1]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#A5B4FC]">
                          Latest
                        </span>
                      )}
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className={`font-mono text-sm font-bold ${scoreTone}`}>
                        {score}%
                      </span>
                      <div className="flex items-center gap-3 text-[11px]">
                        <span className="inline-flex items-center gap-1 text-[#10B981]">
                          <CheckCircle2 className="h-3 w-3" />
                          {item.passedCount}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[#F43F5E]">
                          <XCircle className="h-3 w-3" />
                          {item.failedCount}
                        </span>
                        <span className="text-[#94A3B8]">
                          / {item.totalControls}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
