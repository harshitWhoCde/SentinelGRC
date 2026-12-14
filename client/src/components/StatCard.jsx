export function StatCard({ title, value, subtitle, icon: Icon, tone = 'accent' }) {
  const toneStyles = {
    accent: 'border-[#6366F1]/30 bg-[#6366F1]/10 text-[#6366F1]',
    success: 'border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]',
    warning: 'border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#F59E0B]',
    danger: 'border-[#F43F5E]/30 bg-[#F43F5E]/10 text-[#F43F5E]'
  };

  return (
    <div className="rounded-xl border border-[#1E293B] bg-[#111827] p-5 transition-colors hover:border-[#334155]">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-[#94A3B8]">
            {title}
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-[#F8FAFC]">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 truncate text-xs text-[#94A3B8]">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
              toneStyles[tone] || toneStyles.accent
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
