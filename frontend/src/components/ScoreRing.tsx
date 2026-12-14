import React from 'react';

interface ScoreRingProps {
  score?: number | null;
  grade?: string;
  gradeLabel?: string;
  size?: number;
  strokeWidth?: number;
}

export const ScoreRing: React.FC<ScoreRingProps> = ({
  score = 0,
  grade,
  gradeLabel,
  size = 140,
  strokeWidth = 10,
}) => {
  const safeScore = Math.max(0, Math.min(100, score || 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (safeScore / 100) * circumference;

  let colorClass = 'stroke-teal text-teal';
  if (safeScore < 50) {
    colorClass = 'stroke-danger text-danger';
  } else if (safeScore < 75) {
    colorClass = 'stroke-warning text-warning';
  }

  return (
    <div className="flex flex-col items-center justify-center space-y-2">
      <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
        <svg className="transform -rotate-90 w-full h-full" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            className="stroke-surface-2"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            className={`${colorClass.split(' ')[0]} transition-all duration-700 ease-out`}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className={`text-3xl font-bold tracking-tight tabular-nums ${colorClass.split(' ')[1]}`}>
            {score !== undefined && score !== null ? score : 'N/A'}
          </span>
          {grade && (
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-surface-2 text-txt-primary border border-app-border mt-0.5">
              Grade {grade}
            </span>
          )}
        </div>
      </div>
      {gradeLabel && (
        <span className="text-xs sm:text-sm font-semibold text-txt-secondary tracking-wide uppercase">
          {gradeLabel}
        </span>
      )}
    </div>
  );
};
