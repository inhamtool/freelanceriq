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

  let colorClass = 'stroke-emerald-500 text-emerald-400';
  if (safeScore < 50) {
    colorClass = 'stroke-rose-500 text-rose-400';
  } else if (safeScore < 75) {
    colorClass = 'stroke-amber-500 text-amber-400';
  }

  return (
    <div className="flex flex-col items-center justify-center space-y-2">
      <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
        <svg className="transform -rotate-90 w-full h-full">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            className="stroke-slate-800"
            strokeWidth={strokeWidth}
            fill="transparent"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            className={`${colorClass.split(' ')[0]} transition-all duration-1000 ease-out`}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            fill="transparent"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className={`text-3xl font-extrabold tracking-tight ${colorClass.split(' ')[1]}`}>
            {score !== undefined && score !== null ? score : 'N/A'}
          </span>
          {grade && (
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 mt-0.5">
              Grade {grade}
            </span>
          )}
        </div>
      </div>
      {gradeLabel && (
        <span className="text-sm font-medium text-slate-300 tracking-wide uppercase">
          {gradeLabel}
        </span>
      )}
    </div>
  );
};
