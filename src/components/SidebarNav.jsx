// src/components/SidebarNav.jsx
const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: '⌂' },
  { id: 'map', label: 'Map View', icon: '🗺' },
  { id: 'wards', label: 'Ward Management', icon: '⊞' },
  { id: 'reports', label: 'Reports', icon: '📋' },
  { id: 'abc', label: 'ABC Compliance', icon: '✓' },
  { id: 'cattle', label: 'Cattle Monitoring', icon: '🐄' },
  { id: 'alerts', label: 'Alerts', icon: '▲', badge: true },
];

export default function SidebarNav({ activeNav, onSelectNav, alertCount }) {
  return (
    <aside className="hidden w-56 shrink-0 flex-col justify-between border-r border-slate-800/80 bg-[#0d1620] px-3 py-4 lg:flex">
      <div>
        {/* FieldPulse Brand Header */}
        <div className="mb-6 flex items-center gap-2.5 px-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-500/15 text-emerald-400 shadow-inner">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="6.5" cy="9" r="2.2" />
              <circle cx="10.5" cy="6" r="2.2" />
              <circle cx="15" cy="6.5" r="2.2" />
              <circle cx="18.2" cy="10" r="2.1" />
              <path d="M12 11.2c-3.1 0-5.4 2.4-5.4 5 0 1.8 1.4 3 3.2 3 1 0 1.6-.4 2.2-.4s1.2.4 2.2.4c1.8 0 3.2-1.2 3.2-3 0-2.6-2.3-5-5.4-5z" />
            </svg>
          </div>
          <div>
            <div className="text-base font-extrabold tracking-tight text-white">
              FieldPulse
            </div>
            <div className="text-[11px] font-medium text-slate-400">
              Urban Animal Monitor
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNav(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition ${
                  active
                    ? 'border border-emerald-500/35 bg-gradient-to-r from-emerald-600/30 to-teal-500/10 text-emerald-200 shadow-xs'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span className="w-4 text-center text-sm opacity-90">{item.icon}</span>
                  <span>{item.label}</span>
                </span>
                {item.badge && alertCount > 0 && (
                  <span className="tabular-nums flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
                    {alertCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Bhubaneswar / Cuttack Architectural Silhouette Watermark */}
      <div className="mt-4 pt-3 text-center">
        <svg
          viewBox="0 0 220 68"
          className="mx-auto w-full text-emerald-400/20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        >
          <path d="M5 62 H215" />
          <path d="M22 62 V44 L30 34 L38 44 V62" />
          <path d="M56 62 V30 Q68 12 80 30 V62" />
          <path d="M62 38 H74 M60 46 H76 M58 54 H78" />
          <path d="M96 62 V24 L110 8 L124 24 V62" />
          <path d="M102 28 H118 M100 38 H120 M98 48 H122" />
          <path d="M142 62 V34 Q154 20 166 34 V62" />
          <path d="M180 62 V46 L190 38 L200 46 V62" />
        </svg>
        <div className="mt-1 text-[11px] font-semibold text-slate-300">Bhubaneswar</div>
        <div className="text-[10px] text-slate-500">Cuttack · Twin-City GIS</div>
      </div>
    </aside>
  );
}
