// src/components/AnalyticsRow.jsx
import { useMemo } from 'react';
import { riskOf } from './GisMap';

const DEFAULT_TREND = [
  { day: 'Mon', dogs: 3820, vaccinated: 2140 },
  { day: 'Tue', dogs: 4190, vaccinated: 2480 },
  { day: 'Wed', dogs: 4450, vaccinated: 2720 },
  { day: 'Thu', dogs: 4890, vaccinated: 3040 },
  { day: 'Fri', dogs: 5260, vaccinated: 3390 },
  { day: 'Sat', dogs: 5690, vaccinated: 3710 },
  { day: 'Sun', dogs: 6010, vaccinated: 4050 },
];

export default function AnalyticsRow({ wards, trendData }) {
  const trend = trendData?.length ? trendData : DEFAULT_TREND;

  // Build SVG coordinates for Animal Population Trend
  const chart = useMemo(() => {
    const w = 340;
    const h = 115;
    const padL = 28;
    const padR = 12;
    const padT = 10;
    const padB = 22;
    const maxY = 6500;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const toPts = (key) =>
      trend.map((d, idx) => {
        const x = padL + (idx / Math.max(1, trend.length - 1)) * plotW;
        const y = padT + plotH - (Math.min(maxY, d[key]) / maxY) * plotH;
        return { x, y, val: d[key], day: d.day };
      });

    const dogPts = toPts('dogs');
    const vacPts = toPts('vaccinated');
    const pathFrom = (pts) =>
      pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

    return {
      w,
      h,
      padL,
      padT,
      plotW,
      plotH,
      dogPts,
      vacPts,
      dogPath: pathFrom(dogPts),
      vacPath: pathFrom(vacPts),
    };
  }, [trend]);

  // Compute Ward Risk Distribution donut segments
  const dist = useMemo(() => {
    const total = wards.length || 1;
    const high = wards.filter((w) => riskOf(w) === 'red').length;
    const med = wards.filter((w) => riskOf(w) === 'amber').length;
    const low = wards.filter((w) => riskOf(w) === 'green').length;

    const highPct = Math.round((high / total) * 100);
    const medPct = Math.round((med / total) * 100);
    const lowPct = Math.max(0, 100 - highPct - medPct);

    const r = 38;
    const circ = 2 * Math.PI * r;
    const highLen = (highPct / 100) * circ;
    const medLen = (medPct / 100) * circ;
    const lowLen = (lowPct / 100) * circ;

    return {
      total: wards.length,
      highPct,
      medPct,
      lowPct,
      r,
      circ,
      highLen,
      medLen,
      lowLen,
    };
  }, [wards]);

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
      {/* Left Card: Animal Population Trend */}
      <div className="rounded-2xl border border-slate-700/60 bg-[#121d29] p-4 shadow-md">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-white">Animal Population Trend</h3>
          <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-300">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-400" /> Dogs
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-sky-400" /> Vaccinated
            </span>
          </div>
        </div>

        <svg viewBox={`0 0 ${chart.w} ${chart.h}`} className="h-32 w-full">
          {[0, 2000, 4000, 6000].map((tick) => {
            const y = chart.padT + chart.plotH - (tick / 6500) * chart.plotH;
            return (
              <g key={tick}>
                <line
                  x1={chart.padL}
                  x2={chart.w - 10}
                  y1={y}
                  y2={y}
                  stroke="rgba(148,163,184,0.14)"
                  strokeDasharray="3 3"
                />
                <text x={2} y={y + 3} fill="#64748b" fontSize="9">
                  {tick === 0 ? '0k' : `${tick / 1000}k`}
                </text>
              </g>
            );
          })}

          <path d={chart.dogPath} fill="none" stroke="#10b981" strokeWidth="2.4" strokeLinecap="round" />
          <path d={chart.vacPath} fill="none" stroke="#38bdf8" strokeWidth="2.4" strokeLinecap="round" />

          {chart.dogPts.map((p) => (
            <circle key={`d-${p.day}`} cx={p.x} cy={p.y} r="3" fill="#10b981" stroke="#121d29" strokeWidth="1.5" />
          ))}
          {chart.vacPts.map((p) => (
            <circle key={`v-${p.day}`} cx={p.x} cy={p.y} r="3" fill="#38bdf8" stroke="#121d29" strokeWidth="1.5" />
          ))}

          {chart.dogPts.map((p) => (
            <text
              key={`lbl-${p.day}`}
              x={p.x}
              y={chart.h - 4}
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="9.5"
            >
              {p.day}
            </text>
          ))}
        </svg>
      </div>

      {/* Right Card: Ward Risk Distribution */}
      <div className="rounded-2xl border border-slate-700/60 bg-[#121d29] p-4 shadow-md">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-bold text-white">Ward Risk Distribution</h3>
          <span className="text-[11px] font-medium text-slate-400">WHO 70% Target</span>
        </div>

        <div className="flex items-center justify-around gap-4 pt-1">
          <div className="relative h-28 w-28 shrink-0">
            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
              <circle
                cx="50"
                cy="50"
                r={dist.r}
                fill="none"
                stroke="#1e293b"
                strokeWidth="13"
              />
              <circle
                cx="50"
                cy="50"
                r={dist.r}
                fill="none"
                stroke="#ef4444"
                strokeWidth="13"
                strokeDasharray={`${dist.highLen} ${dist.circ}`}
                strokeDashoffset="0"
              />
              <circle
                cx="50"
                cy="50"
                r={dist.r}
                fill="none"
                stroke="#f59e0b"
                strokeWidth="13"
                strokeDasharray={`${dist.medLen} ${dist.circ}`}
                strokeDashoffset={-dist.highLen}
              />
              <circle
                cx="50"
                cy="50"
                r={dist.r}
                fill="none"
                stroke="#10b981"
                strokeWidth="13"
                strokeDasharray={`${dist.lowLen} ${dist.circ}`}
                strokeDashoffset={-(dist.highLen + dist.medLen)}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="tabular-nums text-lg font-extrabold leading-none text-white">
                {dist.total}
              </span>
              <span className="mt-0.5 text-[10px] font-semibold text-slate-400">Wards</span>
            </div>
          </div>

          <div className="flex-1 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-300">
                <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                High Risk
              </span>
              <span className="tabular-nums font-bold text-white">{dist.highPct}%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-300">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                Medium Risk
              </span>
              <span className="tabular-nums font-bold text-white">{dist.medPct}%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-slate-300">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                Low Risk
              </span>
              <span className="tabular-nums font-bold text-white">{dist.lowPct}%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
