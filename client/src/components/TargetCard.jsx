import { Play, Trash2, Loader2, Globe } from 'lucide-react';

const STATUS_BADGE = {
  Compliant: 'border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]',
  'At Risk': 'border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#F59E0B]',
  'Non-Compliant': 'border-[#F43F5E]/30 bg-[#F43F5E]/10 text-[#F43F5E]',
  Pending: 'border-[#475569]/40 bg-[#1E293B]/60 text-[#94A3B8]'
};

const ENV_BADGE = {
  Production: 'border-[#6366F1]/30 bg-[#6366F1]/10 text-[#818CF8]',
  Staging: 'border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#F59E0B]',
  'Local Test': 'border-[#334155] bg-[#0B1120] text-[#94A3B8]'
};

export function TargetCard({
  target,
  isSelected,
  isScanning,
  isDeleting,
  onSelect,
  onRunScan,
  onDelete
}) {
  const hasScore = typeof target.latestScore === 'number';

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(target._id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(target._id);
        }
      }}
      className={`group cursor-pointer rounded-xl border p-4 transition-all ${
        isSelected
          ? 'border-[#6366F1] bg-[#111827] ring-1 ring-[#6366F1]/40'
          : 'border-[#1E293B] bg-[#0B1120]/70 hover:border-[#334155] hover:bg-[#111827]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-sm font-semibold text-[#F8FAFC]">
              {target.name}
            </h3>
            <span
              className={`rounded border px-1.5 py-0.5 text-[10px] font-medium ${
                ENV_BADGE[target.environment] || ENV_BADGE['Local Test']
              }`}
            >
              {target.environment}
            </span>
          </div>

          <div className="mt-1 flex items-center gap-1.5 text-xs text-[#94A3B8]">
            <Globe className="h-3.5 w-3.5 shrink-0 text-[#64748B]" />
            <span className="truncate font-mono text-[11px]">{target.url}</span>
          </div>
        </div>

        <div className="text-right">
          <span className="font-mono text-base font-bold text-[#F8FAFC]">
            {hasScore ? `${target.latestScore}%` : '--'}
          </span>
          <div className="mt-1">
            <span
              className={`inline-block rounded border px-2 py-0.5 text-[10px] font-semibold ${
                STATUS_BADGE[target.status] || STATUS_BADGE.Pending
              }`}
            >
              {target.status}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[#1E293B] pt-3">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRunScan(target._id);
          }}
          disabled={isScanning || isDeleting}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#6366F1] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#5558E6] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isScanning ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Scanning...</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" />
              <span>Run Audit</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(target._id);
          }}
          disabled={isDeleting || isScanning}
          title={`Delete ${target.name}`}
          aria-label={`Delete ${target.name}`}
          className="inline-flex items-center justify-center rounded-lg border border-[#1E293B] bg-[#0B1120] p-1.5 text-[#94A3B8] transition-colors hover:border-[#F43F5E]/50 hover:bg-[#F43F5E]/10 hover:text-[#F43F5E] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isDeleting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Trash2 className="h-4 w-4" />
          )}
        </button>
      </div>
    </div>
  );
}
