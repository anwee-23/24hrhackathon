// src/components/KpiCards.jsx
function Sparkline({ points, color }) {
  const max = Math.max(...points);
  const min = Math.min(...points);
  const span = max - min || 1;
  const d = points
    .map((v, i) => {
      const x = (i / (points.length - 1)) * 68;
      const y = 24 - ((v - min) / span) * 18;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg width="70" height="28" viewBox="0 0 70 28" className="shrink-0 opacity-90">
      <path d={d} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function KpiCards({ stats }) {
  const cards = [
    {
      label: 'Total Dogs',
      value: stats.trackedDogs.toLocaleString('en-IN'),
      trend: '↑ 6%',
      trendCls: 'text-emerald-400',
      gradient: 'from-emerald-950/70 via-[#12222c] to-[#121c27] border-emerald-500/20',
      iconBg: 'bg-emerald-500/20 text-emerald-400',
      icon: '🐾',
      spark: [34, 41, 38, 46, 52, 49, 58],
      sparkColor: '#10b981',
    },
    {
      label: 'Vaccination Coverage',
      value: `${stats.avgCoverage.toFixed(1)}%`,
      trend: '↑ 2%',
      trendCls: 'text-sky-400',
      gradient: 'from-sky-950/60 via-[#12202d] to-[#121c27] border-sky-500/20',
      iconBg: 'bg-sky-500/20 text-sky-400',
      icon: '◎',
      spark: [52, 54, 53, 57, 60, 61, 64],
      sparkColor: '#38bdf8',
    },
    {
      label: 'High-Risk Wards',
      value: String(stats.highRiskWards),
      trend: `${stats.clusters} Ring${stats.clusters === 1 ? '' : 's'}`,
      trendCls: 'text-rose-400',
      gradient: 'from-rose-950/60 via-[#1d1924] to-[#121c27] border-rose-500/25',
      iconBg: 'bg-rose-500/20 text-rose-400',
      icon: '▲',
      spark: [22, 26, 21, 34, 31, 40, 36],
      sparkColor: '#f43f5e',
    },
    {
      label: 'ABC Compliance',
      value: `${stats.abcCompliancePct}%`,
      trend: `${stats.abcViolations} Flagged`,
      trendCls: stats.abcViolations > 0 ? 'text-amber-300' : 'text-violet-300',
      gradient: 'from-violet-950/60 via-[#181c2e] to-[#121c27] border-violet-500/20',
      iconBg: 'bg-violet-500/20 text-violet-300',
      icon: '🛡',
      spark: [72, 76, 74, 81, 84, 88, 91],
      sparkColor: '#a78bfa',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((c) => (
        <div
          key={c.label}
          className={`flex items-center justify-between gap-3 rounded-2xl border bg-gradient-to-br px-4 py-3.5 shadow-md ${c.gradient}`}
        >
          <div className="flex items-center gap-3">
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg ${c.iconBg}`}>
              {c.icon}
            </div>
            <div>
              <div className="tabular-nums text-2xl font-extrabold leading-tight text-white">
                {c.value}
              </div>
              <div className="mt-0.5 text-xs font-medium text-slate-400">{c.label}</div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1">
            <span className={`tabular-nums text-[11px] font-bold ${c.trendCls}`}>{c.trend}</span>
            <Sparkline points={c.spark} color={c.sparkColor} />
          </div>
        </div>
      ))}
    </div>
  );
}
