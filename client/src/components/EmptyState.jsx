export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#1E293B] bg-[#0B1120]/50 px-6 py-10 text-center">
      {Icon && (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[#1E293B] bg-[#111827] text-[#94A3B8]">
          <Icon className="h-5 w-5" />
        </div>
      )}
      <h3 className="text-sm font-semibold text-[#F8FAFC]">{title}</h3>
      {description && (
        <p className="mt-1 max-w-md text-xs leading-relaxed text-[#94A3B8]">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
