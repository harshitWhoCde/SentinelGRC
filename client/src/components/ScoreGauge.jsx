export function ScoreGauge({ score, size = 148, strokeWidth = 11 }) {
  const hasScore = typeof score === 'number' && !Number.isNaN(score);
  const clampedScore = hasScore ? Math.max(0, Math.min(100, score)) : 0;

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clampedScore / 100) * circumference;

  let strokeColor = '#475569';
  let textColor = 'text-[#94A3B8]';
  let postureLabel = 'Pending';

  if (hasScore) {
    if (clampedScore >= 80) {
      strokeColor = '#10B981';
      textColor = 'text-[#10B981]';
      postureLabel = 'Compliant';
    } else if (clampedScore >= 50) {
      strokeColor = '#F59E0B';
      textColor = 'text-[#F59E0B]';
      postureLabel = 'At Risk';
    } else {
      strokeColor = '#F43F5E';
      textColor = 'text-[#F43F5E]';
      postureLabel = 'Non-Compliant';
    }
  }

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90 transform"
        aria-label={`Compliance score ${hasScore ? `${clampedScore}%` : 'Pending'}`}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="#1E293B"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={hasScore ? dashOffset : circumference}
          className="transition-all duration-700 ease-out"
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-3xl font-bold tracking-tight text-[#F8FAFC]">
          {hasScore ? `${clampedScore}%` : '--'}
        </span>
        <span className={`mt-0.5 text-[11px] font-semibold uppercase tracking-wider ${textColor}`}>
          {postureLabel}
        </span>
      </div>
    </div>
  );
}
