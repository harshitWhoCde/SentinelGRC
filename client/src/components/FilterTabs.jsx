import { Search, X } from 'lucide-react';

const TABS = [
  { id: 'ALL', label: 'All Controls' },
  { id: 'ISO 27001:2022', label: 'ISO 27001:2022' },
  { id: 'DPDPA', label: 'DPDPA' },
  { id: 'FAILED', label: 'Failed Only' }
];

export function FilterTabs({
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  counts
}) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap items-center gap-1.5">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const count = counts?.[tab.id] ?? 0;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                isActive
                  ? 'border-[#6366F1]/60 bg-[#6366F1]/15 text-[#F8FAFC]'
                  : 'border-[#1E293B] bg-[#0B1120] text-[#94A3B8] hover:border-[#334155] hover:text-[#F8FAFC]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                  isActive
                    ? 'bg-[#6366F1]/30 text-[#F8FAFC]'
                    : 'bg-[#111827] text-[#94A3B8]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="relative w-full lg:w-72">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search ID, rule, framework, evidence..."
          aria-label="Search compliance controls"
          className="w-full rounded-lg border border-[#1E293B] bg-[#0B1120] py-1.5 pl-9 pr-8 text-xs text-[#F8FAFC] placeholder-[#64748B] focus:border-[#6366F1] focus:outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#F8FAFC]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
