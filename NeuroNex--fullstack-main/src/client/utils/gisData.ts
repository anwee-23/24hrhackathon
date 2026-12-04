import { ReportItem } from "../types";

export interface WardPolygonData {
  id: string;
  name: string;
  shortName: string;
  locality: string;
  city: "BMC" | "CMC";
  coverage: number;
  dogs: number;
  doses: number;
  riskScore: number;
  risk?: "red" | "amber" | "green";
  polygon: Array<[number, number]>;
}

export interface AbcAuditRecord {
  id: string;
  code: string;
  ward: string;
  captureLat: number;
  captureLng: number;
  releaseLat: number;
  releaseLng: number;
  distanceM: number;
  violation: boolean;
  timestamp: string;
}

export interface CattleHazardPin {
  id: string;
  lat: number;
  lng: number;
  road: string;
  count: number;
}

export interface DbscanClusterData {
  id: string;
  label: string;
  lat: number;
  lng: number;
  radiusM: number;
  points: number;
}

export interface CitizenPinData {
  id: string;
  lat: number;
  lng: number;
  count: number;
  notes: string;
  createdAt: string;
}

export interface GisDashboardData {
  wards: WardPolygonData[];
  citizenReports: CitizenPinData[];
  abcReports: AbcAuditRecord[];
  cattle: CattleHazardPin[];
  clusters: DbscanClusterData[];
}

// Authentic Twin-City Ward Polygons matching the attached Bhubaneswar & Cuttack GIS screenshots
export const INITIAL_WARDS: WardPolygonData[] = [
  {
    id: "ward-23",
    name: "Ward 23 (Nayapalli)",
    shortName: "Ward 23",
    locality: "Nayapalli & IRC Village",
    city: "BMC",
    coverage: 15.7,
    dogs: 1240,
    doses: 673,
    riskScore: 9.4,
    risk: "red",
    polygon: [
      [20.303, 85.804],
      [20.306, 85.822],
      [20.292, 85.825],
      [20.289, 85.807],
    ],
  },
  {
    id: "ward-jagamara",
    name: "Jagamara (ITER Belt)",
    shortName: "Jagamara",
    locality: "Khandagiri – Airport West",
    city: "BMC",
    coverage: 34.2,
    dogs: 1120,
    doses: 401,
    riskScore: 8.6,
    risk: "red",
    polygon: [
      [20.262, 85.792],
      [20.264, 85.809],
      [20.251, 85.814],
      [20.244, 85.798],
      [20.252, 85.789],
    ],
  },
  {
    id: "ward-badambadi",
    name: "Badambadi (Link Road)",
    shortName: "Badambadi",
    locality: "CMC Transit Hub",
    city: "CMC",
    coverage: 29.5,
    dogs: 1380,
    doses: 559,
    riskScore: 8.9,
    risk: "red",
    polygon: [
      [20.466, 85.872],
      [20.471, 85.889],
      [20.457, 85.892],
      [20.454, 85.874],
    ],
  },
  {
    id: "ward-old-town",
    name: "Old Town (Ekamra)",
    shortName: "Old Town",
    locality: "Lingaraj & Tankapani",
    city: "BMC",
    coverage: 52.4,
    dogs: 1090,
    doses: 192,
    riskScore: 6.3,
    risk: "amber",
    polygon: [
      [20.251, 85.826],
      [20.253, 85.845],
      [20.238, 85.847],
      [20.235, 85.822],
    ],
  },
  {
    id: "ward-khandagiri",
    name: "Khandagiri (NH-16)",
    shortName: "Khandagiri",
    locality: "Aiginia & Ghatikia",
    city: "BMC",
    coverage: 48.0,
    dogs: 950,
    doses: 209,
    riskScore: 6.8,
    risk: "amber",
    polygon: [
      [20.278, 85.774],
      [20.279, 85.788],
      [20.257, 85.791],
      [20.253, 85.775],
    ],
  },
  {
    id: "ward-buxi-bazaar",
    name: "Buxi Bazaar (Ward 18)",
    shortName: "Buxi Bazaar",
    locality: "Chandi Chhak & Barabati",
    city: "CMC",
    coverage: 58.2,
    dogs: 840,
    doses: 99,
    riskScore: 5.4,
    risk: "amber",
    polygon: [
      [20.477, 85.854],
      [20.481, 85.871],
      [20.468, 85.873],
      [20.465, 85.855],
    ],
  },
  {
    id: "ward-saheed-nagar",
    name: "Saheed Nagar (Ward 30)",
    shortName: "Saheed Nagar",
    locality: "Maharshi College & Janpath",
    city: "BMC",
    coverage: 74.5,
    dogs: 760,
    doses: 0,
    riskScore: 2.8,
    risk: "green",
    polygon: [
      [20.305, 85.838],
      [20.307, 85.856],
      [20.292, 85.853],
      [20.295, 85.836],
    ],
  },
  {
    id: "ward-cda-6",
    name: "CDA Sector 6 (Ward 3)",
    shortName: "CDA Sec 6",
    locality: "Mahanadi Ring Road",
    city: "CMC",
    coverage: 72.1,
    dogs: 625,
    doses: 0,
    riskScore: 3.1,
    risk: "green",
    polygon: [
      [20.484, 85.826],
      [20.487, 85.844],
      [20.472, 85.846],
      [20.470, 85.828],
    ],
  },
];

export const INITIAL_ABC_AUDITS: AbcAuditRecord[] = [
  {
    id: "abc-901",
    code: "ABC-901",
    ward: "Jagamara (ITER Belt)",
    captureLat: 20.2512,
    captureLng: 85.8025,
    releaseLat: 20.2568,
    releaseLng: 85.8041,
    distanceM: 647,
    violation: true,
    timestamp: "12m ago",
  },
  {
    id: "abc-902",
    code: "ABC-902",
    ward: "Ward 23 (Nayapalli)",
    captureLat: 20.2962,
    captureLng: 85.8142,
    releaseLat: 20.3005,
    releaseLng: 85.8178,
    distanceM: 582,
    violation: true,
    timestamp: "38m ago",
  },
  {
    id: "abc-903",
    code: "ABC-903",
    ward: "Saheed Nagar (Ward 30)",
    captureLat: 20.2974,
    captureLng: 85.8442,
    releaseLat: 20.2981,
    releaseLng: 85.8451,
    distanceM: 122,
    violation: false,
    timestamp: "1h ago",
  },
  {
    id: "abc-904",
    code: "ABC-904",
    ward: "Badambadi (Link Road)",
    captureLat: 20.4612,
    captureLng: 85.8795,
    releaseLat: 20.4654,
    releaseLng: 85.8832,
    distanceM: 590,
    violation: true,
    timestamp: "2h ago",
  },
  {
    id: "abc-905",
    code: "ABC-905",
    ward: "Old Town (Ekamra)",
    captureLat: 20.2435,
    captureLng: 85.8348,
    releaseLat: 20.2442,
    releaseLng: 85.8356,
    distanceM: 114,
    violation: false,
    timestamp: "3h ago",
  },
];

export const INITIAL_DBSCAN_CLUSTERS: DbscanClusterData[] = [
  {
    id: "cluster-bjb",
    label: "Outbreak Cluster",
    lat: 20.2585,
    lng: 85.8435,
    radiusM: 540,
    points: 5,
  },
  {
    id: "cluster-nayapalli",
    label: "Outbreak Cluster",
    lat: 20.2975,
    lng: 85.8135,
    radiusM: 460,
    points: 4,
  },
  {
    id: "cluster-badambadi",
    label: "CMC Hotspot",
    lat: 20.4625,
    lng: 85.8815,
    radiusM: 490,
    points: 6,
  },
];

export const INITIAL_CATTLE_PINS: CattleHazardPin[] = [
  {
    id: "cattle-1",
    lat: 20.2682,
    lng: 85.7865,
    road: "NH-16 Khandagiri Service Corridor",
    count: 3,
  },
  {
    id: "cattle-2",
    lat: 20.2562,
    lng: 85.8624,
    road: "NH-316 Puri Bypass Highway",
    count: 4,
  },
];

export function buildGisDashboardData(
  reports: ReportItem[],
  extraClusters: DbscanClusterData[] = []
): GisDashboardData {
  const citizenReports: CitizenPinData[] = [];
  const cattleFromReports: CattleHazardPin[] = [...INITIAL_CATTLE_PINS];

  reports.forEach((r, idx) => {
    const coords = r.location?.coordinates;
    const lng = coords ? Number(coords[0]) : r.city === "CUTTACK" ? 85.8792 : 85.8436;
    const lat = coords ? Number(coords[1]) : r.city === "CUTTACK" ? 20.4685 : 20.2896;

    if (r.animalType === "COW") {
      cattleFromReports.push({
        id: r._id || `cow-${idx}`,
        lat,
        lng,
        road: `${r.localAddress} (${r.city})`,
        count: r.animalCount || 1,
      });
    } else {
      citizenReports.push({
        id: r._id || `cit-${idx}`,
        lat,
        lng,
        count: r.animalCount || 1,
        notes: `${r.localAddress} · ${r.description}`,
        createdAt: r.createdAt,
      });
    }
  });

  // Ensure baseline pins matching screenshot locations are always present
  citizenReports.push(
    {
      id: "fp-cit-1",
      lat: 20.2512,
      lng: 85.8025,
      count: 6,
      notes: "Jagamara ITER Road · Pack of 6 unvaccinated dogs near campus crossing",
      createdAt: new Date(Date.now() - 120000).toISOString(),
    },
    {
      id: "fp-cit-2",
      lat: 20.2962,
      lng: 85.808,
      count: 9,
      notes: "Ward 23 Nayapalli · 9 stray dogs reported near market square",
      createdAt: new Date(Date.now() - 840000).toISOString(),
    }
  );

  return {
    wards: INITIAL_WARDS,
    citizenReports,
    abcReports: INITIAL_ABC_AUDITS,
    cattle: cattleFromReports,
    clusters: [...INITIAL_DBSCAN_CLUSTERS, ...extraClusters],
  };
}
