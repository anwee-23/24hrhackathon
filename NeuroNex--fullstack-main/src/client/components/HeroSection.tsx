import React from "react";
import { DispatchMetrics } from "../utils/dispatchRules";
import { ResilientImage } from "./ResilientImage";
import { AuthUser } from "../types";
import { ActiveSection } from "./TopBar";

interface HeroSectionProps {
  metrics: DispatchMetrics;
  currentUser: AuthUser | null;
  onOpenReportModal: () => void;
  onNavigateSection: (section: ActiveSection) => void;
  onLogout: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  metrics,
  currentUser,
  onOpenReportModal,
  onNavigateSection,
  onLogout,
}) => {
  return (
    <section
      id="top"
      className="border-b border-[#E4E2DD] bg-[#F8F7F4]"
      aria-label="Twin-City Animal Welfare Overview"
    >
      <div className="max-w-[1360px] mx-auto px-6 pt-8 pb-10">
        {/* Regional & Session Trust Strip (inside Hero, never in Top Bar) */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-[#E4E2DD] text-xs text-[#575653]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[#141413]">
              Odisha Twin-City Animal Welfare &amp; ABC-ARV Network
            </span>
            <span aria-hidden="true">·</span>
            <span>Bhubaneswar (BMC) &amp; Cuttack (CMC)</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              20.2961° N, 85.8245° E Corridor
            </span>
          </div>

          <div className="flex items-center gap-3">
            {currentUser ? (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#575653]">Signed in as</span>
                <span className="font-semibold text-[#141413]">
                  {currentUser.fullName}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular text-[#1B4332] font-semibold">
                  {currentUser.role}
                </span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onLogout}
                  className="underline hover:text-[#141413] cursor-pointer whitespace-nowrap shrink-0"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs">
                <span>Public Citizen Dispatch Access</span>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => {
                    onNavigateSection("volunteers");
                    document
                      .getElementById("volunteers")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="font-semibold text-[#1B4332] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  Volunteer Sign In
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => {
                    onNavigateSection("admin");
                    document
                      .getElementById("admin")
                      ?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="font-semibold text-[#141413] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  Municipal Admin Setup
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 2-Column Editorial Hero Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between py-2">
            <div>
              <p className="text-xs font-semibold text-[#1B4332] mb-3">
                Rapid Street Triage · Anti-Rabies Vaccination · Shelter Dispatch
              </p>
              <h1
                className="font-display font-bold text-[#141413] tracking-tight leading-[1.08] max-w-2xl"
                style={{
                  fontSize: "clamp(2.25rem, 3.8vw, 3.5rem)",
                  textWrap: "balance",
                }}
              >
                Coordinated stray animal rescue and vaccination across
                Bhubaneswar and Cuttack.
              </h1>
              <p className="mt-5 text-base text-[#575653] leading-relaxed max-w-[62ch]">
                Citizens log geotagged stray animal sightings and medical
                emergencies in seconds—no account required. Verified municipal
                volunteers and veterinary response units coordinate ear-notched
                anti-rabies vaccination drives and on-site care from a unified
                field ledger.
              </p>
            </div>

            <div className="mt-8 pt-6 border-t border-[#E4E2DD] flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onOpenReportModal}
                className="px-5 py-3 text-sm font-semibold text-white bg-[#1B4332] rounded-lg hover:bg-[#133124] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Log Field Sighting
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigateSection("map");
                  document
                    .getElementById("map")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className="px-5 py-3 text-sm font-semibold text-[#141413] bg-white border border-[#D5D2C8] rounded-lg hover:bg-[#F0EFEA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Twin-City Map
              </button>
              <span className="text-xs text-[#575653] ml-auto">
                Direct Web &amp; Social Stream Ingestion · GeoJSON Indexed
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative h-full min-h-[300px] lg:min-h-[380px] rounded-xl overflow-hidden border border-[#E4E2DD] bg-[#EAE8E1]">
              <ResilientImage
                src="/src/assets/images/hero_odisha_rescue_1796368397296.jpg"
                alt="Field veterinary volunteer examining a community dog along a shaded avenue in Bhubaneswar"
                animalType="DOG"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex flex-col justify-end p-6">
                <p className="text-xs font-mono-tabular text-white/80">
                  FIELD UNIT BMC-04 · JAYADEV VIHAR CORRIDOR
                </p>
                <p className="text-sm font-medium text-white mt-1">
                  Mobile ABC-ARV examination and roadside wound care for
                  community dogs in Bhubaneswar Ward 16.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full-Width 4-Column Quantitative KPI Strip */}
      <div className="border-t border-[#E4E2DD] bg-white">
        <div className="max-w-[1360px] mx-auto px-6 grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E4E2DD]">
          <div className="py-5 lg:pr-6">
            <p className="text-xs text-[#575653]">Total Logged Incidents</p>
            <div className="mt-1 flex items-baseline justify-between">
              <span
                className="text-2xl font-bold font-mono-tabular text-[#141413]"
                data-testid="metric-total-reports"
              >
                {metrics.totalReports}
              </span>
              <span className="text-xs text-[#575653] font-mono-tabular">
                {metrics.bhubaneswarCount} BMC · {metrics.cuttackCount} CMC
              </span>
            </div>
          </div>

          <div className="py-5 lg:px-6">
            <p className="text-xs text-[#575653]">Animals Accounted For</p>
            <div className="mt-1 flex items-baseline justify-between">
              <span
                className="text-2xl font-bold font-mono-tabular text-[#141413]"
                data-testid="metric-total-animals"
              >
                {metrics.totalAnimals}
              </span>
              <span className="text-xs text-[#575653]">
                Cumulative headcount
              </span>
            </div>
          </div>

          <div className="py-5 lg:px-6">
            <p className="text-xs text-[#575653]">
              Unvaccinated (ARV Dispatch Needed)
            </p>
            <div className="mt-1 flex items-baseline justify-between">
              <span
                className="text-2xl font-bold font-mono-tabular text-[#B45309]"
                data-testid="metric-unvaccinated"
              >
                {metrics.unvaccinatedAnimals}
              </span>
              <span className="text-xs text-[#575653] font-mono-tabular">
                {metrics.openReports} awaiting triage
              </span>
            </div>
          </div>

          <div className="py-5 lg:pl-6">
            <p className="text-xs text-[#575653]">
              Verified Resolutions &amp; Vaccinations
            </p>
            <div className="mt-1 flex items-baseline justify-between">
              <span
                className="text-2xl font-bold font-mono-tabular text-[#1B4332]"
                data-testid="metric-resolved"
              >
                {metrics.resolvedReports}
              </span>
              <span className="text-xs text-[#575653] font-mono-tabular">
                {metrics.assignedReports} active in field
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
