// src/api/client.js — Drop-in compatible with neuronex-backend-complete.zip
import axios from 'axios';
import uiMock from '../data/dashboard-mock-data.json';
import gisMock from '../data/gisMockData.json';

// Leave empty ('') for instant offline/mock mode.
// Set to 'http://localhost:5000' to talk to the live Express + PostgreSQL/Memory backend.
const API_BASE = '';

const http = axios.create({ baseURL: API_BASE });

const initialMock = {
  ...gisMock,
  ...uiMock,
};

let localState = structuredClone(initialMock);

function haversineM(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export async function getDashboard() {
  if (API_BASE) {
    const { data } = await http.get('/api/dashboard');
    return data;
  }
  return structuredClone(localState);
}

export async function submitCitizenReport({ lat, lng, count, notes }) {
  const payload = {
    lat: Number(lat),
    lng: Number(lng),
    count: Number(count),
    notes: notes ?? '',
  };

  if (API_BASE) {
    const { data } = await http.post('/api/report/citizen', payload);
    return data;
  }

  const match = localState.citizenReports.find(
    (r) => haversineM(r.lat, r.lng, payload.lat, payload.lng) <= 100,
  );
  if (match) {
    match.count = Math.max(Number(match.count), payload.count);
    return { deduplicated: true, mergedCount: match.count };
  }

  localState.citizenReports.unshift({
    id: Date.now(),
    ...payload,
    createdAt: new Date().toISOString(),
  });
  return { deduplicated: false };
}

export async function submitAbcReport({ ward, captureLat, captureLng, releaseLat, releaseLng }) {
  const payload = {
    ward: ward || 'Twin-City Zone',
    captureLat: Number(captureLat),
    captureLng: Number(captureLng),
    releaseLat: Number(releaseLat),
    releaseLng: Number(releaseLng),
  };

  if (API_BASE) {
    const { data } = await http.post('/api/report/abc', payload);
    return data;
  }

  const distanceM = haversineM(
    payload.captureLat,
    payload.captureLng,
    payload.releaseLat,
    payload.releaseLng,
  );
  const violation = distanceM > 200;
  const code = `ABC-${901 + localState.abcReports.length}`;

  localState.abcReports.unshift({
    id: code,
    code,
    ...payload,
    distanceM,
    violation,
  });
  return { code, distanceM, violation };
}

export async function simulateSurge() {
  if (API_BASE) {
    const { data } = await http.post('/api/simulate-surge');
    return data;
  }

  if (!localState.clusters.some((c) => c.id === 'surge-jagamara')) {
    localState.clusters.push({
      id: 'surge-jagamara',
      lat: 20.2512,
      lng: 85.8025,
      radiusM: 450,
      points: 4,
      label: 'Jagamara Outbreak',
    });
    localState.citizenReports.unshift(
      { id: Date.now() + 1, lat: 20.2525, lng: 85.8018, count: 8, notes: 'Surge alert · ITER Gate 2', createdAt: new Date().toISOString() },
      { id: Date.now() + 2, lat: 20.2500, lng: 85.8035, count: 7, notes: 'Surge alert · Jagamara Sq', createdAt: new Date().toISOString() },
    );
  }
  return { ok: true };
}

export async function resetDemo() {
  if (API_BASE) {
    const { data } = await http.post('/api/reset-demo');
    return data;
  }
  localState = structuredClone(initialMock);
  return { ok: true };
}
