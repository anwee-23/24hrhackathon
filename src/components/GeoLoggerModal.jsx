// src/components/GeoLoggerModal.jsx — FieldPulse Dark Theme
import { useEffect, useMemo, useState } from 'react';
import { submitAbcReport, submitCitizenReport } from '../api/client';

function calcHaversineM(lat1, lng1, lat2, lng2) {
  const a1 = Number(lat1);
  const o1 = Number(lng1);
  const a2 = Number(lat2);
  const o2 = Number(lng2);
  if (![a1, o1, a2, o2].every(Number.isFinite)) return null;
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(a2 - a1);
  const dLng = toRad(o2 - o1);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a1)) * Math.cos(toRad(a2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)));
}

export default function GeoLoggerModal({ open, initialCoords, onClose, onRefresh }) {
  const [tab, setTab] = useState('citizen');

  const [lat, setLat] = useState('20.2515');
  const [lng, setLng] = useState('85.8027');
  const [count, setCount] = useState('11');
  const [notes, setNotes] = useState('Pack near ITER hostel road');

  const [ward, setWard] = useState('Ward 23 · Nayapalli');
  const [capLat, setCapLat] = useState('20.2940');
  const [capLng, setCapLng] = useState('85.8050');
  const [relLat, setRelLat] = useState('20.29832');
  const [relLng, setRelLng] = useState('85.8050');

  const [banner, setBanner] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialCoords?.lat != null && initialCoords?.lng != null) {
      setLat(String(initialCoords.lat));
      setLng(String(initialCoords.lng));
      setCapLat(String(initialCoords.lat));
      setCapLng(String(initialCoords.lng));
    }
    setBanner(null);
  }, [initialCoords, open]);

  const previewDist = useMemo(
    () => calcHaversineM(capLat, capLng, relLat, relLng),
    [capLat, capLng, relLat, relLng],
  );

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setBanner(null);
    try {
      if (tab === 'citizen') {
        const res = await submitCitizenReport({ lat, lng, count, notes });
        if (res?.deduplicated || res?.merged) {
          setBanner({
            tone: 'teal',
            title: 'Deduplicated & Merged via MAX(count)',
            detail: `Matched existing sighting within 100m. Pack count updated to ${res.mergedCount ?? count}.`,
          });
        } else {
          setBanner({
            tone: 'green',
            title: 'Citizen Sighting Pinned',
            detail: `Saved at ${Number(lat).toFixed(4)}, ${Number(lng).toFixed(4)}.`,
          });
        }
      } else {
        const res = await submitAbcReport({
          ward,
          captureLat: capLat,
          captureLng: capLng,
          releaseLat: relLat,
          releaseLng: relLng,
        });
        const dist = Number(res?.distanceM ?? res?.distance ?? 0);
        if (res?.violation || dist > 200) {
          setBanner({
            tone: 'red',
            title: `VIOLATION ${dist}m (>200m Legal Limit)`,
            detail: 'Flagged under ABC Rules 2023 Rule 11(19) and plotted on the live map.',
          });
        } else {
          setBanner({
            tone: 'green',
            title: `Compliant ABC Release (${dist}m)`,
            detail: 'Within the 200m capture-to-release legal threshold.',
          });
        }
      }
      await onRefresh?.();
    } catch (err) {
      setBanner({
        tone: 'red',
        title: 'Submission Failed',
        detail: err?.message || 'Unable to log report.',
      });
    } finally {
      setSaving(false);
    }
  }

  const bannerCls = {
    teal: 'border-teal-400 bg-teal-500/15 text-teal-200',
    red: 'border-red-500 bg-red-500/15 text-red-200',
    green: 'border-emerald-400 bg-emerald-500/15 text-emerald-200',
  };

  return (
    <div
      className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-700 bg-[#121d29] text-slate-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div>
            <h2 className="text-sm font-extrabold text-white">FieldPulse GeoLogger</h2>
            <p className="text-[11px] text-slate-400">
              {initialCoords
                ? `Pinned GPS: ${initialCoords.lat}, ${initialCoords.lng}`
                : 'Log stray packs or audit ABC Rule 11(19) compliance'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-xs font-bold text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            ✕
          </button>
        </div>

        <div className="p-5">
          <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-xl bg-[#0b131c] p-1">
            <button
              type="button"
              onClick={() => {
                setTab('citizen');
                setBanner(null);
              }}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                tab === 'citizen'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Citizen Sighting
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('abc');
                setBanner(null);
              }}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                tab === 'abc'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              ABC Audit (Rule 11)
            </button>
          </div>

          {banner && (
            <div className={`mb-4 rounded-xl border-l-4 p-3 text-xs ${bannerCls[banner.tone]}`}>
              <div className="font-extrabold">{banner.title}</div>
              <div className="mt-0.5 text-[11px] opacity-90">{banner.detail}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            {tab === 'citizen' ? (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block font-semibold text-slate-300">
                    Latitude
                    <input
                      className="tabular-nums mt-1 w-full rounded-lg border border-slate-700 bg-[#0b131c] px-2.5 py-2 text-white focus:border-emerald-500 focus:outline-none"
                      value={lat}
                      onChange={(e) => setLat(e.target.value)}
                      required
                    />
                  </label>
                  <label className="block font-semibold text-slate-300">
                    Longitude
                    <input
                      className="tabular-nums mt-1 w-full rounded-lg border border-slate-700 bg-[#0b131c] px-2.5 py-2 text-white focus:border-emerald-500 focus:outline-none"
                      value={lng}
                      onChange={(e) => setLng(e.target.value)}
                      required
                    />
                  </label>
                </div>

                <label className="block font-semibold text-slate-300">
                  Dog Pack Count
                  <input
                    type="number"
                    min="1"
                    className="tabular-nums mt-1 w-full rounded-lg border border-slate-700 bg-[#0b131c] px-2.5 py-2 text-white focus:border-emerald-500 focus:outline-none"
                    value={count}
                    onChange={(e) => setCount(e.target.value)}
                    required
                  />
                </label>

                <label className="block font-semibold text-slate-300">
                  Notes
                  <input
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0b131c] px-2.5 py-2 text-white focus:border-emerald-500 focus:outline-none"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </label>
              </>
            ) : (
              <>
                <label className="block font-semibold text-slate-300">
                  Ward / Zone
                  <input
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-[#0b131c] px-2.5 py-2 text-white focus:border-emerald-500 focus:outline-none"
                    value={ward}
                    onChange={(e) => setWard(e.target.value)}
                    required
                  />
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block font-semibold text-slate-300">
                    Capture Lat
                    <input
                      className="tabular-nums mt-1 w-full rounded-lg border border-slate-700 bg-[#0b131c] px-2.5 py-2 text-white focus:border-emerald-500 focus:outline-none"
                      value={capLat}
                      onChange={(e) => setCapLat(e.target.value)}
                      required
                    />
                  </label>
                  <label className="block font-semibold text-slate-300">
                    Capture Lng
                    <input
                      className="tabular-nums mt-1 w-full rounded-lg border border-slate-700 bg-[#0b131c] px-2.5 py-2 text-white focus:border-emerald-500 focus:outline-none"
                      value={capLng}
                      onChange={(e) => setCapLng(e.target.value)}
                      required
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block font-semibold text-slate-300">
                    Release Lat
                    <input
                      className="tabular-nums mt-1 w-full rounded-lg border border-slate-700 bg-[#0b131c] px-2.5 py-2 text-white focus:border-emerald-500 focus:outline-none"
                      value={relLat}
                      onChange={(e) => setRelLat(e.target.value)}
                      required
                    />
                  </label>
                  <label className="block font-semibold text-slate-300">
                    Release Lng
                    <input
                      className="tabular-nums mt-1 w-full rounded-lg border border-slate-700 bg-[#0b131c] px-2.5 py-2 text-white focus:border-emerald-500 focus:outline-none"
                      value={relLng}
                      onChange={(e) => setRelLng(e.target.value)}
                      required
                    />
                  </label>
                </div>

                {previewDist !== null && (
                  <div
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-[11px] font-semibold ${
                      previewDist > 200
                        ? 'border-red-500/40 bg-red-500/15 text-red-200'
                        : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                    }`}
                  >
                    <span>Live Haversine Distance</span>
                    <span className="tabular-nums font-extrabold">
                      {previewDist}m · {previewDist > 200 ? 'VIOLATION (>200m)' : 'COMPLIANT'}
                    </span>
                  </div>
                )}
              </>
            )}

            <button
              type="submit"
              disabled={saving}
              className="mt-1 w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-500 disabled:opacity-50"
            >
              {saving
                ? 'Saving…'
                : tab === 'citizen'
                  ? 'Submit Citizen Report'
                  : 'Log ABC Release Audit'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
