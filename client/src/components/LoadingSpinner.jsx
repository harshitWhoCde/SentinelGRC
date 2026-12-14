import { Loader2 } from 'lucide-react';

export function LoadingSpinner({ label = 'Loading...', size = 'md' }) {
  const sizeClass =
    size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-8 w-8' : 'h-5 w-5';

  return (
    <div className="flex flex-col items-center justify-center gap-2.5 py-8 text-[#94A3B8]">
      <Loader2 className={`${sizeClass} animate-spin text-[#6366F1]`} />
      {label && <span className="text-xs font-medium">{label}</span>}
    </div>
  );
}
