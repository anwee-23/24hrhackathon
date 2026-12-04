import test from "node:test";
import assert from "node:assert/strict";
import {
  computeDispatchMetrics,
  filterReports,
  projectCoordinatesToMap,
  unprojectMapToCoordinates,
  validateReportDraft,
} from "./dispatchRules";
import { buildGisDashboardData, INITIAL_WARDS } from "./gisData";
import { ReportItem } from "../types";

const sampleReports: ReportItem[] = [
  {
    _id: "r1",
    city: "BHUBANESWAR",
    localAddress: "Saheed Nagar, Ward 30",
    animalType: "DOG",
    animalCount: 2,
    vaccinationStatus: "UNVACCINATED",
    description: "Two friendly stray dogs needing anti-rabies vaccination.",
    image: "",
    status: "REPORTED",
    source: "WEB",
    createdAt: "2026-12-03T10:00:00.000Z",
  },
  {
    _id: "r2",
    city: "CUTTACK",
    localAddress: "Buxi Bazaar Road",
    animalType: "COW",
    animalCount: 3,
    vaccinationStatus: "UNKNOWN",
    description: "Stray cattle blocking drainage lane near market.",
    image: "",
    status: "ASSIGNED",
    assignedTo: "Dr. Subhashree",
    source: "WEB",
    createdAt: "2026-12-03T11:00:00.000Z",
  },
  {
    _id: "r3",
    city: "BHUBANESWAR",
    localAddress: "Jayadev Vihar",
    animalType: "DOG",
    animalCount: 1,
    vaccinationStatus: "VACCINATED",
    description: "Booster vaccination administered and ear-notch confirmed.",
    image: "",
    status: "RESOLVED",
    source: "TWITTER",
    createdAt: "2026-12-03T12:00:00.000Z",
  },
];

test("computeDispatchMetrics tallies headcounts and statuses accurately", () => {
  const metrics = computeDispatchMetrics(sampleReports);
  assert.equal(metrics.totalReports, 3);
  assert.equal(metrics.totalAnimals, 6);
  assert.equal(metrics.unvaccinatedAnimals, 2);
  assert.equal(metrics.vaccinatedAnimals, 1);
  assert.equal(metrics.openReports, 1);
  assert.equal(metrics.assignedReports, 1);
  assert.equal(metrics.resolvedReports, 1);
  assert.equal(metrics.bhubaneswarCount, 2);
  assert.equal(metrics.cuttackCount, 1);
});

test("filterReports filters by city, status, animalType, vaccinationStatus, and query", () => {
  const bbsrOnly = filterReports(sampleReports, {
    city: "BHUBANESWAR",
    status: "ALL",
    animalType: "ALL",
    vaccinationStatus: "ALL",
    searchQuery: "",
  });
  assert.equal(bbsrOnly.length, 2);

  const searchBuxi = filterReports(sampleReports, {
    city: "ALL",
    status: "ALL",
    animalType: "ALL",
    vaccinationStatus: "ALL",
    searchQuery: "buxi bazaar",
  });
  assert.equal(searchBuxi.length, 1);
  assert.equal(searchBuxi[0]._id, "r2");
});

test("validateReportDraft rejects invalid address, count, or short description", () => {
  const badAddress = validateReportDraft({
    city: "BHUBANESWAR",
    localAddress: "abc",
    landmark: "",
    animalType: "DOG",
    animalCount: 1,
    vaccinationStatus: "UNVACCINATED",
    description: "Valid description with sufficient detail.",
    image: "",
    latitude: "",
    longitude: "",
    reporterContact: "",
  });
  assert.equal(badAddress.valid, false);

  const goodDraft = validateReportDraft({
    city: "CUTTACK",
    localAddress: "CDA Sector 6, Ward 3",
    landmark: "Near Justice Square",
    animalType: "DOG",
    animalCount: 3,
    vaccinationStatus: "UNVACCINATED",
    description: "Three puppies near park gate needing ARV camp visit.",
    image: "",
    latitude: "20.4762",
    longitude: "85.8341",
    reporterContact: "+91 94370 00000",
  });
  assert.equal(goodDraft.valid, true);
});

test("projectCoordinatesToMap and unprojectMapToCoordinates round-trip within Twin-City bounds", () => {
  const origLng = 85.8436;
  const origLat = 20.2896;
  const projected = projectCoordinatesToMap(origLng, origLat);
  assert.ok(projected.xPercent >= 12 && projected.xPercent <= 88);
  assert.ok(projected.yPercent >= 14 && projected.yPercent <= 86);

  const roundTrip = unprojectMapToCoordinates(
    projected.xPercent,
    projected.yPercent
  );
  assert.ok(Math.abs(roundTrip.lng - origLng) < 0.002);
  assert.ok(Math.abs(roundTrip.lat - origLat) < 0.002);
});

test("buildGisDashboardData integrates live reports into citizen and cattle GIS layers", () => {
  const gis = buildGisDashboardData(sampleReports, [
    {
      id: "surge-1",
      label: "Surge Cluster",
      lat: 20.28,
      lng: 85.83,
      radiusM: 500,
      points: 7,
    },
  ]);
  assert.equal(gis.wards.length, INITIAL_WARDS.length);
  // 2 dog reports + 2 baseline pins = 4 citizen pins
  assert.equal(gis.citizenReports.length, 4);
  // 1 cow report + 2 baseline highway pins = 3 cattle pins
  assert.equal(gis.cattle.length, 3);
  // 3 initial DBSCAN clusters + 1 surge cluster = 4 clusters
  assert.equal(gis.clusters.length, 4);
});
