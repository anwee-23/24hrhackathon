export type CityType = "BHUBANESWAR" | "CUTTACK";
export type AnimalType = "DOG" | "CAT" | "COW" | "OTHER";
export type VaccinationStatus = "UNVACCINATED" | "VACCINATED" | "UNKNOWN";
export type ReportStatus = "REPORTED" | "ASSIGNED" | "RESOLVED" | "REJECTED";
export type ReportSource = "WEB" | "TWITTER";
export type UserRole = "VOLUNTEER" | "ADMIN";

export interface StoredReport {
  _id: string;
  city: CityType;
  localAddress: string;
  landmark?: string;
  location?: {
    type: "Point";
    coordinates: [number, number]; // [lng, lat]
  };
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
  updatedAt: string;
}

export interface StoredUser {
  _id: string;
  fullName: string;
  email: string;
  password: string;
  adharPic: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface StoredPendingUser {
  _id: string;
  fullName: string;
  email: string;
  password: string;
  adharPic: string;
  wardPreference?: string;
  createdAt: string;
  updatedAt: string;
}

// Authentic SVG data URI for sample KYC ID document card preview
const createSampleIdSvg = (name: string, city: string, idSuffix: string) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="280" viewBox="0 0 480 280">
    <rect width="480" height="280" rx="12" fill="#F4F3EE" stroke="#D5D2C8" stroke-width="2"/>
    <rect x="0" y="0" width="480" height="44" fill="#1B4332"/>
    <text x="24" y="28" font-family="monospace" font-size="13" font-weight="600" fill="#FFFFFF">GOVT OF ODISHA · CITIZEN KYC VERIFICATION</text>
    <rect x="24" y="68" width="96" height="116" rx="6" fill="#E4E2DD" stroke="#C8C4B8"/>
    <circle cx="72" cy="112" r="22" fill="#8C887B"/>
    <path d="M40 168 C40 144 104 144 104 168" fill="#8C887B"/>
    <text x="144" y="88" font-family="sans-serif" font-size="11" fill="#6E6D68">FULL NAME</text>
    <text x="144" y="108" font-family="sans-serif" font-size="16" font-weight="700" fill="#141413">${name}</text>
    <text x="144" y="138" font-family="sans-serif" font-size="11" fill="#6E6D68">MUNICIPAL JURISDICTION</text>
    <text x="144" y="156" font-family="sans-serif" font-size="14" font-weight="600" fill="#141413">${city}, ODISHA</text>
    <text x="144" y="186" font-family="monospace" font-size="13" font-weight="600" fill="#1B4332">XXXX-XXXX-${idSuffix}</text>
    <line x1="24" y1="224" x2="456" y2="224" stroke="#E4E2DD" stroke-width="1"/>
    <text x="24" y="250" font-family="monospace" font-size="11" fill="#575653">AUTHENTICATED VOLUNTEER CREDENTIAL · PRANISEVA</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const initialReports: StoredReport[] = [
  {
    _id: "65f1a2b3c4d5e6f7a8b9c001",
    city: "BHUBANESWAR",
    localAddress: "Saheed Nagar, Ward 30, Near Bhawani Mall Crossing",
    landmark: "Opposite BMC Ward Office banyan tree",
    location: {
      type: "Point",
      coordinates: [85.8436, 20.2896],
    },
    animalType: "DOG",
    animalCount: 2,
    vaccinationStatus: "UNVACCINATED",
    description:
      "Two adult Indian pariah dogs resting near the sandstone wall outside the market lane. Neither has an ear-notch ABC-ARV marker; one has a minor right forelimb limp requiring topical dressing and anti-rabies vaccination.",
    image: "/src/assets/images/report_dog_saheed_nagar_1796368396657.jpg",
    status: "REPORTED",
    source: "WEB",
    reporterContact: "+91 94370 81240",
    createdAt: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
  },
  {
    _id: "65f1a2b3c4d5e6f7a8b9c002",
    city: "CUTTACK",
    localAddress: "Buxi Bazaar to Chandi Chhak Main Road, Ward 18",
    landmark: "Near Satyam Stores & Old Secretariat wall",
    location: {
      type: "Point",
      coordinates: [85.8792, 20.4685],
    },
    animalType: "COW",
    animalCount: 2,
    vaccinationStatus: "UNKNOWN",
    description:
      "Two stray cattle resting close to the rainwater drainage channel along the main thoroughfare. Traffic congestion building up during morning commute; require safe relocation and veterinary hydration check.",
    image: "/src/assets/images/report_cattle_cuttack_1796368398430.jpg",
    status: "ASSIGNED",
    assignedTo: "Dr. Subhashree Mohanty",
    source: "WEB",
    reporterContact: "+91 98611 45019",
    createdAt: new Date(Date.now() - 1000 * 60 * 115).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
  },
  {
    _id: "65f1a2b3c4d5e6f7a8b9c003",
    city: "BHUBANESWAR",
    localAddress: "Patia InfoCity Road, Ward 2, Sikharchandi Vihar Lane 4",
    landmark: "Behind KIIT Campus 3 Gate",
    location: {
      type: "Point",
      coordinates: [85.8189, 20.3534],
    },
    animalType: "CAT",
    animalCount: 1,
    vaccinationStatus: "UNVACCINATED",
    description:
      "Young ginger-and-white domestic stray cat sheltering on stone courtyard steps after heavy rain. Friendly temperament, needs baseline FVRCP/rabies vaccination and temporary foster coordination.",
    image: "/src/assets/images/report_cat_patia_1796368398690.jpg",
    status: "REPORTED",
    source: "TWITTER",
    tweetId: "189401294810293",
    reporterHandle: "@odisha_civic_watch",
    reporterContact: "+91 70084 23910",
    createdAt: new Date(Date.now() - 1000 * 60 * 190).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 190).toISOString(),
  },
  {
    _id: "65f1a2b3c4d5e6f7a8b9c004",
    city: "BHUBANESWAR",
    localAddress: "Jayadev Vihar Square to Ekamra Kanan Service Road, Ward 16",
    landmark: "Near Regional Plant Resource Centre Gate",
    location: {
      type: "Point",
      coordinates: [85.8165, 20.2998],
    },
    animalType: "DOG",
    animalCount: 1,
    vaccinationStatus: "VACCINATED",
    description:
      "Community dog examined on site by mobile veterinary volunteer team. Annual ARV booster administered, ear-notch verified, and paw abrasion cleaned and dressed.",
    image: "/src/assets/images/hero_odisha_rescue_1796368397296.jpg",
    status: "RESOLVED",
    assignedTo: "Ananya Das",
    resolvedAt: new Date(Date.now() - 1000 * 60 * 55).toISOString(),
    source: "WEB",
    reporterContact: "+91 94382 11904",
    createdAt: new Date(Date.now() - 1000 * 60 * 320).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 55).toISOString(),
  },
  {
    _id: "65f1a2b3c4d5e6f7a8b9c005",
    city: "CUTTACK",
    localAddress: "CDA Sector 6, Ring Road Approach, Ward 3",
    landmark: "Near Justice Square Park East Gate",
    location: {
      type: "Point",
      coordinates: [85.8341, 20.4762],
    },
    animalType: "DOG",
    animalCount: 4,
    vaccinationStatus: "UNVACCINATED",
    description:
      "Litter of four juvenile stray dogs near the residential park boundary wall. Residents requested ABC-ARV camp scheduling and reflective collar tagging to prevent night-time road accidents.",
    image: "/src/assets/images/report_dog_saheed_nagar_1796368396657.jpg",
    status: "ASSIGNED",
    assignedTo: "Siddharth Patnaik",
    source: "TWITTER",
    tweetId: "189401883710441",
    reporterHandle: "@cuttack_cares",
    reporterContact: "+91 82490 67321",
    createdAt: new Date(Date.now() - 1000 * 60 * 410).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 140).toISOString(),
  },
  {
    _id: "65f1a2b3c4d5e6f7a8b9c006",
    city: "BHUBANESWAR",
    localAddress: "Old Town Lingaraj Temple North Road, Ward 59",
    landmark: "Near Bindusagar East Bank Mandap",
    location: {
      type: "Point",
      coordinates: [85.8338, 20.2412],
    },
    animalType: "COW",
    animalCount: 1,
    vaccinationStatus: "VACCINATED",
    description:
      "Elderly stray bull with ingested plastic risk reported by temple street vendors. Examined by BMC vet team, cleared of obstruction, tagged, and shifted to Jamukoli Gosala shelter.",
    image: "/src/assets/images/report_cattle_cuttack_1796368398430.jpg",
    status: "RESOLVED",
    assignedTo: "Dr. Subhashree Mohanty",
    resolvedAt: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
    source: "WEB",
    reporterContact: "+91 99371 50823",
    createdAt: new Date(Date.now() - 1000 * 60 * 600).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
  },
];

// Password hashes are never seeded with static plaintext shortcuts;
// users create/claim accounts dynamically via bcrypt on the server.
const initialUsers: StoredUser[] = [];

const initialPendingUsers: StoredPendingUser[] = [
  {
    _id: "65f1a2b3c4d5e6f7a8b9d101",
    fullName: "Debasish Rout",
    email: "debasish.rout@odishavet.org",
    password: "$2b$10$unclaimedPendingVolunteerHashPlaceholder01",
    adharPic: createSampleIdSvg("DEBASISH ROUT", "BHUBANESWAR", "4829"),
    createdAt: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
  },
  {
    _id: "65f1a2b3c4d5e6f7a8b9d102",
    fullName: "Priyanka Senapati",
    email: "priyanka.senapati@cmcvolunteer.in",
    password: "$2b$10$unclaimedPendingVolunteerHashPlaceholder02",
    adharPic: createSampleIdSvg("PRIYANKA SENAPATI", "CUTTACK", "9104"),
    createdAt: new Date(Date.now() - 1000 * 60 * 210).toISOString(),
    updatedAt: new Date(Date.now() - 1000 * 60 * 210).toISOString(),
  },
];

export const memoryStore = {
  reports: [...initialReports],
  users: [...initialUsers],
  pendingUsers: [...initialPendingUsers],
  fieldRoster: [
    {
      _id: "roster-1",
      fullName: "Dr. Subhashree Mohanty",
      role: "VOLUNTEER" as UserRole,
      city: "CUTTACK" as CityType,
      wardZone: "CMC Wards 12–24 (Buxi Bazaar & Barabati)",
      specialization: "Bovine Triage & Mobile Veterinary Surgery",
      completedCases: 48,
    },
    {
      _id: "roster-2",
      fullName: "Ananya Das",
      role: "VOLUNTEER" as UserRole,
      city: "BHUBANESWAR" as CityType,
      wardZone: "BMC North Zone (Patia, Chandrasekharpur, Jayadev Vihar)",
      specialization: "Canine ABC-ARV & Rapid Vaccination Drives",
      completedCases: 63,
    },
    {
      _id: "roster-3",
      fullName: "Siddharth Patnaik",
      role: "VOLUNTEER" as UserRole,
      city: "CUTTACK" as CityType,
      wardZone: "CMC West Zone (CDA Sectors 6–11 & Markat Nagar)",
      specialization: "Night Rescue & Reflective Collar Drives",
      completedCases: 34,
    },
    {
      _id: "roster-4",
      fullName: "ipsita.behera@bmcrescue.in",
      fullNameDisplay: "Ipsita Behera",
      role: "VOLUNTEER" as UserRole,
      city: "BHUBANESWAR" as CityType,
      wardZone: "BMC South-East Zone (Saheed Nagar, Old Town, Kalpana)",
      specialization: "Feline Foster & Post-Op Recovery",
      completedCases: 29,
    },
  ],
};

export const generateObjectId = (): string => {
  const timestamp = Math.floor(Date.now() / 1000)
    .toString(16)
    .padStart(8, "0");
  let randomHex = "";
  for (let i = 0; i < 16; i++) {
    randomHex += Math.floor(Math.random() * 16).toString(16);
  }
  return timestamp + randomHex;
};
