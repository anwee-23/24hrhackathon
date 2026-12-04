import {
  AnimalType,
  CityType,
  NewReportDraft,
  ReportFilterState,
  ReportItem,
  ReportStatus,
  VaccinationStatus,
} from "../types";

// Bounding box for the Bhubaneswar - Cuttack Twin-City Corridor (Odisha, India)
export const TWIN_CITY_BOUNDS = {
  minLat: 20.22,
  maxLat: 20.51,
  minLng: 85.77,
  maxLng: 85.92,
};

export interface DispatchMetrics {
  totalReports: number;
  totalAnimals: number;
  unvaccinatedAnimals: number;
  vaccinatedAnimals: number;
  openReports: number;
  assignedReports: number;
  resolvedReports: number;
  bhubaneswarCount: number;
  cuttackCount: number;
}

export function filterReports(
  reports: ReportItem[],
  filters: ReportFilterState
): ReportItem[] {
  const query = filters.searchQuery.trim().toLowerCase();

  return reports.filter((report) => {
    if (filters.city !== "ALL" && report.city !== filters.city) {
      return false;
    }
    if (filters.status !== "ALL" && report.status !== filters.status) {
      return false;
    }
    if (
      filters.animalType !== "ALL" &&
      report.animalType !== filters.animalType
    ) {
      return false;
    }
    if (
      filters.vaccinationStatus !== "ALL" &&
      report.vaccinationStatus !== filters.vaccinationStatus
    ) {
      return false;
    }
    if (query.length > 0) {
      const searchable = [
        report.localAddress,
        report.landmark || "",
        report.description,
        report.city,
        report.animalType,
        report.assignedTo || "",
        report.reporterHandle || "",
        report._id,
      ]
        .join(" ")
        .toLowerCase();
      if (!searchable.includes(query)) {
        return false;
      }
    }
    return true;
  });
}

export function computeDispatchMetrics(reports: ReportItem[]): DispatchMetrics {
  let totalAnimals = 0;
  let unvaccinatedAnimals = 0;
  let vaccinatedAnimals = 0;
  let openReports = 0;
  let assignedReports = 0;
  let resolvedReports = 0;
  let bhubaneswarCount = 0;
  let cuttackCount = 0;

  for (const r of reports) {
    const count = Math.max(1, Number(r.animalCount) || 1);
    totalAnimals += count;

    if (r.vaccinationStatus === "UNVACCINATED") {
      unvaccinatedAnimals += count;
    } else if (r.vaccinationStatus === "VACCINATED") {
      vaccinatedAnimals += count;
    }

    if (r.status === "REPORTED") openReports++;
    if (r.status === "ASSIGNED") assignedReports++;
    if (r.status === "RESOLVED") resolvedReports++;

    if (r.city === "BHUBANESWAR") bhubaneswarCount++;
    if (r.city === "CUTTACK") cuttackCount++;
  }

  return {
    totalReports: reports.length,
    totalAnimals,
    unvaccinatedAnimals,
    vaccinatedAnimals,
    openReports,
    assignedReports,
    resolvedReports,
    bhubaneswarCount,
    cuttackCount,
  };
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateReportDraft(draft: NewReportDraft): ValidationResult {
  const validCities: CityType[] = ["BHUBANESWAR", "CUTTACK"];
  const validAnimals: AnimalType[] = ["DOG", "CAT", "COW", "OTHER"];
  const validVacc: VaccinationStatus[] = [
    "UNVACCINATED",
    "VACCINATED",
    "UNKNOWN",
  ];

  if (!validCities.includes(draft.city)) {
    return { valid: false, error: "Please select a valid municipal city." };
  }
  if (!draft.localAddress || draft.localAddress.trim().length < 4) {
    return {
      valid: false,
      error: "Please enter a specific street or ward address (min 4 characters).",
    };
  }
  if (!validAnimals.includes(draft.animalType)) {
    return { valid: false, error: "Please select a valid animal category." };
  }
  const count = Number(draft.animalCount);
  if (!Number.isInteger(count) || count < 1 || count > 100) {
    return {
      valid: false,
      error: "Animal headcount must be a whole number between 1 and 100.",
    };
  }
  if (!validVacc.includes(draft.vaccinationStatus)) {
    return { valid: false, error: "Please select a valid vaccination status." };
  }
  if (!draft.description || draft.description.trim().length < 10) {
    return {
      valid: false,
      error:
        "Please provide a field description of at least 10 characters to help dispatch teams.",
    };
  }

  const hasLat = draft.latitude.trim() !== "";
  const hasLng = draft.longitude.trim() !== "";
  if (hasLat !== hasLng) {
    return {
      valid: false,
      error: "Please provide both latitude and longitude, or leave both blank.",
    };
  }
  if (hasLat && hasLng) {
    const lat = Number(draft.latitude);
    const lng = Number(draft.longitude);
    if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return {
        valid: false,
        error: "Please enter valid geographic coordinates.",
      };
    }
  }

  return { valid: true };
}

export function projectCoordinatesToMap(
  lng: number,
  lat: number
): { xPercent: number; yPercent: number } {
  const { minLat, maxLat, minLng, maxLng } = TWIN_CITY_BOUNDS;
  const clampedLng = Math.max(minLng, Math.min(maxLng, lng));
  const clampedLat = Math.max(minLat, Math.min(maxLat, lat));

  const xRatio = (clampedLng - minLng) / (maxLng - minLng);
  // North (higher latitude) is towards the top (smaller yPercent)
  const yRatio = 1 - (clampedLat - minLat) / (maxLat - minLat);

  // Keep a 12% visual margin inside the map viewport so pins never touch borders
  return {
    xPercent: Number((12 + xRatio * 76).toFixed(2)),
    yPercent: Number((14 + yRatio * 72).toFixed(2)),
  };
}

export function unprojectMapToCoordinates(
  xPercent: number,
  yPercent: number
): { lng: number; lat: number } {
  const { minLat, maxLat, minLng, maxLng } = TWIN_CITY_BOUNDS;
  const normalizedX = Math.max(0, Math.min(1, (xPercent - 12) / 76));
  const normalizedY = Math.max(0, Math.min(1, (yPercent - 14) / 72));

  const lng = minLng + normalizedX * (maxLng - minLng);
  const lat = maxLat - normalizedY * (maxLat - minLat);

  return {
    lng: Number(lng.toFixed(4)),
    lat: Number(lat.toFixed(4)),
  };
}

export function formatCityLabel(city: CityType): string {
  return city === "BHUBANESWAR" ? "Bhubaneswar (BMC)" : "Cuttack (CMC)";
}

export function formatAnimalLabel(animal: AnimalType): string {
  const map: Record<AnimalType, string> = {
    DOG: "Canine (Indie Dog)",
    CAT: "Feline (Cat)",
    COW: "Bovine (Stray Cattle)",
    OTHER: "Other Species",
  };
  return map[animal] || animal;
}

export function formatStatusLabel(status: ReportStatus): string {
  const map: Record<ReportStatus, string> = {
    REPORTED: "Reported · Awaiting Triage",
    ASSIGNED: "Assigned · Unit Dispatched",
    RESOLVED: "Resolved · Verified",
    REJECTED: "Archived · Duplicate",
  };
  return map[status] || status;
}

export function formatVaccinationLabel(status: VaccinationStatus): string {
  const map: Record<VaccinationStatus, string> = {
    UNVACCINATED: "Unvaccinated (ARV Needed)",
    VACCINATED: "Vaccinated (Ear-Notched)",
    UNKNOWN: "Status Unverified",
  };
  return map[status] || status;
}
