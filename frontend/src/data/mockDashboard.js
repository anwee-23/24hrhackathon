const mockDashboard = {
  wards: [
    {
      id: "Ward 23",
      name: "Ward 23",
      coverage: 32,
      dogs: 145,
      dosesNeeded: 99,
      polygon: [
        [20.305, 85.815],
        [20.315, 85.815],
        [20.315, 85.830],
        [20.305, 85.830]
      ]
    },
    {
      id: "Ward 24",
      name: "Ward 24",
      coverage: 58,
      dogs: 120,
      dosesNeeded: 50,
      polygon: [
        [20.315, 85.815],
        [20.325, 85.815],
        [20.325, 85.830],
        [20.315, 85.830]
      ]
    },
    {
      id: "Ward 25",
      name: "Ward 25",
      coverage: 82,
      dogs: 95,
      dosesNeeded: 17,
      polygon: [
        [20.305, 85.830],
        [20.315, 85.830],
        [20.315, 85.845],
        [20.305, 85.845]
      ]
    }
  ],

  citizenReports: [
    {
      id: 1,
      lat: 20.310,
      lng: 85.822,
      count: 5,
      createdAt: "2026-12-03T10:30:00"
    },
    {
      id: 2,
      lat: 20.319,
      lng: 85.824,
      count: 3,
      createdAt: "2026-12-03T11:00:00"
    }
  ],

  abcReports: [
    {
      id: 1,
      captureLat: 20.308,
      captureLng: 85.819,
      releaseLat: 20.311,
      releaseLng: 85.822,
      distanceM: 180
    },
    {
      id: 2,
      captureLat: 20.320,
      captureLng: 85.820,
      releaseLat: 20.325,
      releaseLng: 85.830,
      distanceM: 350
    }
  ],

  cattle: [
    {
      id: 1,
      lat: 20.313,
      lng: 85.840,
      road: "Sample Road"
    }
  ],

  clusters: [
    {
      id: 1,
      lat: 20.312,
      lng: 85.825,
      radiusM: 450,
      points: 8,
      label: "High-risk cluster"
    }
  ]
};

export default mockDashboard;