import { ShieldCheck, Activity, RefreshCw } from 'lucide-react';

export function Header({ apiStatus, onRefresh, isRefreshing }) {
  const isOperational = apiStatus === 'operational';

  return (
    <header className="sticky top-0 z-30 border-b border-[#1E293B] bg-[#0B1120]/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#6366F1]/40 bg-[#6366F1]/15 text-[#6366F1]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-lg font-semibold tracking-tight text-[#F8FAFC]">
                SentinelGRC
              </h1>
              <span className="rounded border border-[#1E293B] bg-[#111827] px-2 py-0.5 font-mono text-[11px] font-medium text-[#94A3B8]">
                v1.0
              </span>
            </div>
            <p className="text-xs text-[#94A3B8]">Compliance-as-Code Engine</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="hidden items-center gap-2 sm:flex">
            <span className="rounded-md border border-[#1E293B] bg-[#111827] px-2.5 py-1 text-xs font-medium text-[#F8FAFC]">
              ISO 27001:2022
            </span>
            <span className="rounded-md border border-[#1E293B] bg-[#111827] px-2.5 py-1 text-xs font-medium text-[#F8FAFC]">
              India DPDPA
            </span>
          </div>

          <div
            className={`flex items-center gap-2 rounded-md border px-2.5 py-1 text-xs font-medium ${
              isOperational
                ? 'border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]'
                : 'border-[#F43F5E]/30 bg-[#F43F5E]/10 text-[#F43F5E]'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isOperational ? 'animate-pulse bg-[#10B981]' : 'bg-[#F43F5E]'
              }`}
            />
            <Activity className="h-3.5 w-3.5" />
            <span>
              {apiStatus === 'checking'
                ? 'Checking Engine'
                : isOperational
                  ? 'Engine Operational'
                  : 'Engine Degraded'}
            </span>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            title="Refresh dashboard data"
            className="inline-flex items-center gap-1.5 rounded-md border border-[#1E293B] bg-[#111827] px-3 py-1.5 text-xs font-medium text-[#F8FAFC] transition-colors hover:border-[#6366F1]/50 hover:bg-[#1E293B]/60 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>
    </header>
  );
}
