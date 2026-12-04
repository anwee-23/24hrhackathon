// src/components/RightRail.jsx
import { useMemo, useState } from 'react';
import { riskOf } from './GisMap';

export default function RightRail({
  wards,
  citizenReports,
  abcReports,
  selectedWard,
  onFlyToWard,
  onFlyToPoint,
  onOpenLogger,
}) {
  const [showAllWards, setShowAllWards] = useState(false);
  const [showAllReports, setShowAllReports] = useState(false);

  const priorityWards = useMemo(() => {
    const sorted = [...wards].sort((a, b) => a.coverage - b.coverage);
    return showAllWards ? sorted : sorted.slice(0, 3);
  }, [wards, showAllWards]);

  // Combine citizen sightings + ABC audits into one unified "Recent Reports" feed
  const feed = useMemo(() => {
    const items = [];
    citizenReports.forEach((r, i) => {
      items.push({
        id: `cit-${r.id ?? i}`,
        kind: 'citizen',
        title: 'Citizen Report',
        detail: `${r.count} dogs · ${r.lat.toFixed(4)}, ${r.lng.toFixed(4)}`,
        ago: i === 0 ? '2m ago' : `${(i + 1) * 7}m ago`,
        statusColor: 'bg-emerald-400',
        lat: r.lat,
        lng: r.lng,
      });
    });
    abcReports.forEach((r, i) => {
      items.push({
        id: `abc-${r.id ?? i}`,
        kind: 'abc',
        title: `ABC Audit · ${r.code}`,
        detail: `${r.distanceM} m · ${r.violation ? 'Violation (>200m)' : 'Compliant'}`,
        ago: `${(i + 1) * 12}m ago`,
        statusColor: r.violation ? 'bg-red-500' : 'bg-emerald-400',
        lat: r.relLat,
        lng: r.relLng,
      });
    });
    // Interleave cleanly so both types appear in top 3
    const interleaved = [];
    const maxLen = Math.max(citizenReports.length, abcReports.length);
    for (let i = 0; i < maxLen; i += 1) {
      if (citizenReports[i]) {
        const c = items.find((x) => x.id === `cit-${citizenReports[i].id ?? i}`);
        if (c) interleaved.push(c);
      }
      if (abcReports[i]) {
        const a = items.find((x) => x.id === `abc-${abcReports[i].id ?? i}`);
        if (a) interleaved.push(a);
      }
    }
    return showAllReports ? interleaved.slice(0, 8) : interleaved.slice(0, 3);
  }, [citizenReports, abcReports, showAllReports]);

  const selectedId =
    selectedWard && typeof selectedWard === 'object'
      ? String(selectedWard.id ?? selectedWard.name)
      : selectedWard
        ? String(selectedWard)
        : null;

  return (
    <div className="flex w-full shrink-0 flex-col gap-3 xl:w-80">
      {/* CARD 1: Priority Wards */}
      <section className="rounded-2xl border border-slate-700/60 bg-[#121d29] p-4 shadow-md">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-amber-400">▲</span>
            <h2 className="text-sm font-bold text-white">Priority Wards</h2>
          </div>
          <button
            type="button"
            onClick={() => setShowAllWards((v) => !v)}
            className="text-[11px] font-semibold text-slate-400 hover:text-emerald-300"
          >
            {showAllWards ? 'Show Top 3' : 'View All →'}
          </button>
        </div>

        <div className="space-y-2">
          {priorityWards.map((w) => {
            const risk = riskOf(w);
            const active = String(w.id) === selectedId;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => onFlyToWard?.(w)}
                className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                  active
                    ? 'border-emerald-400/70 bg-emerald-500/10'
                    : 'border-slate-800 bg-[#0e1722] hover:border-slate-700 hover:bg-[#162332]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      risk === 'red'
                        ? 'bg-red-500'
                        : risk === 'amber'
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-slate-100">
                      {w.name}
                      {w.locality ? ` (${w.locality})` : ''}
                    </div>
                    <div className="tabular-nums text-[11px] text-slate-400">
                      Coverage:{' '}
                      <span
                        className={
                          risk === 'red'
                            ? 'font-semibold text-red-400'
                            : risk === 'amber'
                              ? 'font-semibold text-amber-300'
                              : 'font-semibold text-emerald-400'
                        }
                      >
                        {w.coverage.toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>

                <span
                  className={`shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-bold ${
                    risk === 'red'
                      ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                      : risk === 'amber'
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  }`}
                >
                  {risk === 'red' ? 'High Risk' : risk === 'amber' ? 'Watch' : 'Safe'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* CARD 2: Recent Reports */}
      <section className="rounded-2xl border border-slate-700/60 bg-[#121d29] p-4 shadow-md">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-white">Recent Reports</h2>
          <button
            type="button"
            onClick={() => setShowAllReports((v) => !v)}
            className="text-[11px] font-semibold text-slate-400 hover:text-emerald-300"
          >
            {showAllReports ? 'Compact' : 'View All →'}
          </button>
        </div>

        <div className="space-y-2">
          {feed.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onFlyToPoint?.(item.lat, item.lng, 15)}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0e1722] px-3 py-2 text-left transition hover:border-slate-700 hover:bg-[#162332]"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-sm">
                  {item.kind === 'citizen' ? '🐾' : '📋'}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-slate-100">{item.title}</div>
                  <div className="tabular-nums truncate text-[11px] text-slate-400">
                    {item.detail}
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <span className="text-[10px] text-slate-400">{item.ago}</span>
                <span className={`h-2 w-2 rounded-full ${item.statusColor}`} />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* CARD 3: Emerald Gradient "Log a Report" CTA (matches screenshot bottom-right) */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-500 via-teal-600 to-emerald-700 p-4 text-white shadow-lg">
        <div className="pointer-events-none absolute -bottom-3 -right-2 text-6xl opacity-15">
          🐾
        </div>
        <div className="flex items-start gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20 text-sm">
            📍
          </div>
          <div>
            <h2 className="text-base font-extrabold tracking-tight">Log a Report</h2>
            <p className="mt-0.5 text-xs leading-relaxed text-emerald-50/90">
              Report dog packs, ABC compliance, or cattle hazards directly on the map.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenLogger}
          className="mt-4 w-full rounded-xl bg-white py-2.5 text-xs font-extrabold text-emerald-900 shadow-sm transition hover:bg-emerald-50"
        >
          Open GeoLogger →
        </button>
      </section>
    </div>
  );
}
