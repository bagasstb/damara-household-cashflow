import type { CategorySpending } from "@/types";

interface DonutChartProps {
  spending: CategorySpending[];
  cycleName?: string;
}

export default function DonutChart({ spending, cycleName }: DonutChartProps) {
  const circumference = 282.6; // 2 * PI * 45
  let cumulativeAngle = -90;

  const segments = spending
    .filter((s) => s.percentage > 0)
    .slice(0, 4)
    .map((s) => {
      const angle = (s.percentage / 100) * 360;
      const offset = circumference - (s.percentage / 100) * circumference;
      const rotation = cumulativeAngle;
      cumulativeAngle += angle;

      return {
        ...s,
        offset,
        rotation,
      };
    });

  const othersPct = Math.max(
    0,
    100 - spending.slice(0, 4).reduce((sum, s) => sum + s.percentage, 0)
  );

  return (
    <div className="bg-white dark:bg-dark-surface p-5 md:p-6 rounded-2xl border border-stone-200/80 dark:border-white/[0.08] shadow-[0_1px_2px_rgba(28,25,23,0.04)] dark:shadow-none">
      <div className="flex justify-between items-center gap-2 mb-5">
        <h3 className="text-sm font-semibold text-stone-900 dark:text-zinc-50">
          Spending Breakdown
        </h3>
        {cycleName && (
          <span className="text-xs font-medium text-stone-500 dark:text-zinc-400">
            {cycleName}
          </span>
        )}
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="relative flex items-center justify-center shrink-0">
          <svg width="124" height="124" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="transparent"
              strokeWidth="10"
              className="stroke-stone-100 dark:stroke-zinc-800"
            />
            {segments.map((seg, i) => (
              <circle
                key={seg.category}
                cx="50"
                cy="50"
                r="45"
                fill="transparent"
                stroke={seg.color}
                strokeWidth="10"
                className="donut-segment"
                strokeDasharray={circumference}
                style={
                  {
                    "--offset": seg.offset,
                    strokeDashoffset: seg.offset,
                    animationDelay: `${i * 0.12}s`,
                  } as React.CSSProperties
                }
                transform={`rotate(${seg.rotation} 50 50)`}
              />
            ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-xs font-medium text-stone-400 dark:text-zinc-500 leading-none">
              Total
            </span>
            <span className="text-base font-bold font-mono tabular-nums text-stone-900 dark:text-zinc-50 mt-0.5">
              100%
            </span>
          </div>
        </div>

        <div className="flex-1 space-y-2.5 w-full min-w-0">
          {spending.slice(0, 4).map((s) => (
            <div key={s.category} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: s.color }}
                />
                <span className="text-xs font-medium text-stone-700 dark:text-zinc-300 truncate">
                  {s.category}
                </span>
              </div>
              <span className="text-xs font-semibold font-mono tabular-nums text-stone-900 dark:text-zinc-100 shrink-0">
                {s.percentage}%
              </span>
            </div>
          ))}

          {othersPct > 0 && (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full bg-stone-300 dark:bg-zinc-600 shrink-0" />
                <span className="text-xs font-medium text-stone-500 dark:text-zinc-400">
                  Lainnya
                </span>
              </div>
              <span className="text-xs font-semibold font-mono tabular-nums text-stone-700 dark:text-zinc-300 shrink-0">
                {othersPct}%
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
