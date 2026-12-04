export type CityType = "BHUBANESWAR" | "CUTTACK";
export type AnimalType = "DOG" | "CAT" | "COW" | "OTHER";
export type VaccinationStatus = "UNVACCINATED" | "VACCINATED" | "UNKNOWN";
export type ReportStatus = "REPORTED" | "ASSIGNED" | "RESOLVED" | "REJECTED";
export type ReportSource = "WEB" | "TWITTER";
export type UserRole = "VOLUNTEER" | "ADMIN";

export interface GeoPoint {
  type: "Point";
  coordinates: [number, number]; // [lng, lat]
}

export interface ReportItem {
  _id: string;
  city: CityType;
  localAddress: string;
  landmark?: string;
  location?: GeoPoint;
  animalType: AnimalType;
  animalCount: number;
  vaccinationStatus: VaccinationStatus;
  description: string;
  image: string;
  status: ReportStatus;
  assignedTo?: string;
  resolvedAt?: string;
  source: ReportSource;
  tweetId?: string;
  reporterHandle?: string;
  reporterContact?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AuthUser {
  _id: string;
  fullName: string;
  email: string;
  role: UserRole;
  token?: string;
}

export interface PendingVolunteer {
  _id: string;
  fullName: string;
  email: string;
  adharPic: string;
  createdAt: string;
}

export interface ActiveVolunteer {
  _id: string;
  fullName: string;
  email: string;
  role: UserRole;
  city?: CityType;
  wardZone?: string;
  specialization?: string;
  completedCases?: number;
}

export interface ReportFilterState {
  city: "ALL" | CityType;
  status: "ALL" | ReportStatus;
  animalType: "ALL" | AnimalType;
  vaccinationStatus: "ALL" | VaccinationStatus;
  searchQuery: string;
}

export interface NewReportDraft {
  city: CityType;
  localAddress: string;
  landmark: string;
  animalType: AnimalType;
  animalCount: number;
  vaccinationStatus: VaccinationStatus;
  description: string;
  image: string;
  latitude: string;
  longitude: string;
  reporterContact: string;
}
