import React, { useState } from "react";
import {
  ActiveVolunteer,
  AnimalType,
  AuthUser,
  CityType,
  ReportFilterState,
  ReportItem,
  ReportStatus,
  VaccinationStatus,
} from "../types";
import {
  formatAnimalLabel,
  formatCityLabel,
  formatStatusLabel,
  formatVaccinationLabel,
} from "../utils/dispatchRules";
import { ResilientImage } from "./ResilientImage";

interface DispatchFeedProps {
  reports: ReportItem[];
  isLoading: boolean;
  filters: ReportFilterState;
  selectedReport: ReportItem | null;
  currentUser: AuthUser | null;
  volunteers: ActiveVolunteer[];
  onUpdateFilters: (next: Partial<ReportFilterState>) => void;
  onResetFilters: () => void;
  onSelectReport: (report: ReportItem) => void;
  onOpenReportModal: () => void;
  onAssignReport: (reportId: string, volunteerName: string) => Promise<void>;
  onResolveReport: (reportId: string) => Promise<void>;
  onDeleteReport: (reportId: string) => Promise<void>;
}

export const DispatchFeed: React.FC<DispatchFeedProps> = ({
  reports,
  isLoading,
  filters,
  selectedReport,
  currentUser,
  volunteers,
  onUpdateFilters,
  onResetFilters,
  onSelectReport,
  onOpenReportModal,
  onAssignReport,
  onResolveReport,
  onDeleteReport,
}) => {
  const [viewMode, setViewMode] = useState<"editorial" | "ledger">("editorial");
  const [assigneeInput, setAssigneeInput] = useState<string>("");
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const cityTabs: Array<{ value: "ALL" | CityType; label: string }> = [
    { value: "ALL", label: "All Jurisdictions" },
    { value: "BHUBANESWAR", label: "Bhubaneswar (BMC)" },
    { value: "CUTTACK", label: "Cuttack (CMC)" },
  ];

  const statusTabs: Array<{ value: "ALL" | ReportStatus; label: string }> = [
    { value: "ALL", label: "All Statuses" },
    { value: "REPORTED", label: "Reported" },
    { value: "ASSIGNED", label: "Assigned" },
    { value: "RESOLVED", label: "Resolved" },
  ];

  const animalTabs: Array<{ value: "ALL" | AnimalType; label: string }> = [
    { value: "ALL", label: "All Species" },
    { value: "DOG", label: "Dogs" },
    { value: "COW", label: "Cattle" },
    { value: "CAT", label: "Cats" },
    { value: "OTHER", label: "Other" },
  ];

  const vaccTabs: Array<{ value: "ALL" | VaccinationStatus; label: string }> = [
    { value: "ALL", label: "All ARV States" },
    { value: "UNVACCINATED", label: "Unvaccinated" },
    { value: "VACCINATED", label: "Vaccinated" },
    { value: "UNKNOWN", label: "Unverified" },
  ];

  const formatTimestamp = (iso: string) => {
    try {
      const date = new Date(iso);
      const diffMins = Math.max(
        1,
        Math.round((Date.now() - date.getTime()) / 60000)
      );
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHrs = Math.round(diffMins / 60);
      if (diffHrs < 24) return `${diffHrs}h ago`;
      return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
      });
    } catch {
      return "Recent";
    }
  };

  const activeReport = selectedReport || reports[0] || null;

  return (
    <section
      id="feed"
      className="py-12 scroll-mt-20 border-b border-[#E4E2DD]"
      aria-label="Live Field Dispatch Feed"
    >
      <div className="max-w-[1360px] mx-auto px-6">
        {/* Section Heading & View Mode Controls */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E4E2DD]">
          <div>
            <p className="text-xs font-semibold text-[#1B4332]">
              01. Live Incident &amp; Vaccination Ledger
            </p>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-[#141413] mt-1">
              Twin-City Field Dispatch Registry
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search Input */}
            <div className="relative">
              <label htmlFor="report-search" className="sr-only">
                Search reports by ward, landmark, or species
              </label>
              <input
                id="report-search"
                type="search"
                value={filters.searchQuery}
                onChange={(e) =>
                  onUpdateFilters({ searchQuery: e.target.value })
                }
                placeholder="Search ward, landmark, species..."
                className="w-64 px-3.5 py-2 text-xs bg-white border border-[#D5D2C8] rounded-lg text-[#141413] placeholder:text-[#8C887B] focus:outline-2 focus:outline-[#1B4332]"
              />
            </div>

            {/* Interactive View Switcher */}
            <div
              className="flex items-center gap-1 p-1 bg-[#EAE8E1] rounded-lg"
              role="group"
              aria-label="Display mode"
            >
              <button
                type="button"
                onClick={() => setViewMode("editorial")}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === "editorial"
                    ? "bg-white text-[#141413] shadow-xs"
                    : "text-[#575653] hover:text-[#141413]"
                }`}
              >
                Editorial Cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode("ledger")}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === "ledger"
                    ? "bg-white text-[#141413] shadow-xs"
                    : "text-[#575653] hover:text-[#141413]"
                }`}
              >
                Tabular Ledger
              </button>
            </div>
          </div>
        </div>

        {/* Segmented Filter Controls Bar */}
        <div className="py-4 border-b border-[#E4E2DD] flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* City Filter */}
            <div
              className="flex items-center gap-1 p-1 bg-[#EAE8E1] rounded-lg"
              role="group"
              aria-label="Filter by city"
            >
              {cityTabs.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => onUpdateFilters({ city: tab.value })}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filters.city === tab.value
                      ? "bg-white text-[#141413] shadow-xs"
                      : "text-[#575653] hover:text-[#141413]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Status Filter */}
            <div
              className="flex items-center gap-1 p-1 bg-[#EAE8E1] rounded-lg"
              role="group"
              aria-label="Filter by status"
            >
              {statusTabs.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => onUpdateFilters({ status: tab.value })}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filters.status === tab.value
                      ? "bg-white text-[#141413] shadow-xs"
                      : "text-[#575653] hover:text-[#141413]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Species Filter */}
            <div
              className="flex items-center gap-1 p-1 bg-[#EAE8E1] rounded-lg"
              role="group"
              aria-label="Filter by species"
            >
              {animalTabs.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => onUpdateFilters({ animalType: tab.value })}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filters.animalType === tab.value
                      ? "bg-white text-[#141413] shadow-xs"
                      : "text-[#575653] hover:text-[#141413]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Vaccination Filter */}
            <div
              className="flex items-center gap-1 p-1 bg-[#EAE8E1] rounded-lg"
              role="group"
              aria-label="Filter by vaccination status"
            >
              {vaccTabs.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() =>
                    onUpdateFilters({ vaccinationStatus: tab.value })
                  }
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filters.vaccinationStatus === tab.value
                      ? "bg-white text-[#141413] shadow-xs"
                      : "text-[#575653] hover:text-[#141413]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#575653]">
            <span className="font-mono-tabular">
              Showing {reports.length}{" "}
              {reports.length === 1 ? "incident" : "incidents"}
            </span>
            {(filters.city !== "ALL" ||
              filters.status !== "ALL" ||
              filters.animalType !== "ALL" ||
              filters.vaccinationStatus !== "ALL" ||
              filters.searchQuery.trim() !== "") && (
              <button
                type="button"
                onClick={onResetFilters}
                className="font-semibold text-[#1B4332] hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>

        {/* Loading State */}
        {isLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8">
            <div className="lg:col-span-7 space-y-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-40 rounded-xl bg-white border border-[#E4E2DD] p-6 animate-pulse"
                />
              ))}
            </div>
            <div className="lg:col-span-5 h-96 rounded-xl bg-white border border-[#E4E2DD] p-6 animate-pulse" />
          </div>
        ) : reports.length === 0 ? (
          /* Empty State */
          <div className="my-10 p-12 bg-white border border-[#E4E2DD] rounded-xl text-center max-w-xl mx-auto">
            <h3 className="font-display text-lg font-bold text-[#141413]">
              No field sightings match the active filter criteria
            </h3>
            <p className="text-sm text-[#575653] mt-2">
              Clear your current ward or species filter to inspect all
              Bhubaneswar and Cuttack reports, or log a new stray animal
              sighting directly.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onResetFilters}
                className="px-4 py-2 text-xs font-semibold text-[#141413] bg-[#F0EFEA] rounded-lg hover:bg-[#E4E2DD] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Clear All Filters
              </button>
              <button
                type="button"
                onClick={onOpenReportModal}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#1B4332] rounded-lg hover:bg-[#133124] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Log First Entry
              </button>
            </div>
          </div>
        ) : viewMode === "editorial" ? (
          /* Editorial Master-Detail Split Layout */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8 items-start">
            {/* Left Column: Incident Cards List */}
            <div
              className="lg:col-span-7 space-y-4"
              data-testid="dispatch-card-list"
            >
              {reports.map((report) => {
                const isSelected = activeReport?._id === report._id;
                return (
                  <article
                    key={report._id}
                    onClick={() => onSelectReport(report)}
                    className={`group rounded-xl bg-white border transition-colors cursor-pointer overflow-hidden ${
                      isSelected
                        ? "border-[#1B4332] ring-1 ring-[#1B4332]"
                        : "border-[#E4E2DD] hover:border-[#C8C4B8]"
                    }`}
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12">
                      <div className="sm:col-span-4 h-48 sm:h-full min-h-[160px] bg-[#EAE8E1] border-b sm:border-b-0 sm:border-r border-[#E4E2DD]">
                        <ResilientImage
                          src={report.image}
                          alt={`${report.animalType} sighting at ${report.localAddress}`}
                          animalType={report.animalType}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="sm:col-span-8 p-5 flex flex-col justify-between">
                        <div>
                          {/* Zero-Pill Metadata Kicker: Clean unboxed text with · separators */}
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#575653]">
                            <span className="font-semibold text-[#141413]">
                              {report.city}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {formatAnimalLabel(report.animalType)} (
                              <span className="font-mono-tabular">
                                {report.animalCount}
                              </span>
                              )
                            </span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                report.vaccinationStatus === "UNVACCINATED"
                                  ? "text-[#B45309] font-medium"
                                  : report.vaccinationStatus === "VACCINATED"
                                  ? "text-[#1B4332] font-medium"
                                  : "text-[#575653]"
                              }
                            >
                              {report.vaccinationStatus}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular">
                              {formatTimestamp(report.createdAt)}
                            </span>
                          </div>

                          <h3 className="font-display text-lg font-bold text-[#141413] mt-1.5 group-hover:text-[#1B4332] transition-colors">
                            {report.localAddress}
                          </h3>

                          {report.landmark && (
                            <p className="text-xs text-[#575653] mt-0.5">
                              Landmark: {report.landmark}
                            </p>
                          )}

                          <p className="text-sm text-[#3F3E3C] mt-2.5 line-clamp-2 leading-relaxed">
                            {report.description}
                          </p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-[#F0EFEA] flex flex-wrap items-center justify-between gap-2 text-xs text-[#575653]">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`font-semibold ${
                                report.status === "RESOLVED"
                                  ? "text-[#1B4332]"
                                  : report.status === "ASSIGNED"
                                  ? "text-[#1E40AF]"
                                  : "text-[#B45309]"
                              }`}
                            >
                              {formatStatusLabel(report.status)}
                            </span>
                            {report.assignedTo && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>Unit: {report.assignedTo}</span>
                              </>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="font-mono-tabular text-[11px]">
                              {report.source === "TWITTER"
                                ? `X/Twitter ${report.reporterHandle || ""}`
                                : "Web Portal"}
                            </span>
                            <span aria-hidden="true">·</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectReport(report);
                              }}
                              className="font-semibold text-[#141413] hover:text-[#1B4332] underline cursor-pointer whitespace-nowrap shrink-0"
                            >
                              Inspect Dossier
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Right Column: Selected Incident Dossier */}
            <aside
              className="lg:col-span-5 lg:sticky lg:top-20 rounded-xl bg-white border border-[#E4E2DD] overflow-hidden"
              aria-label="Selected Incident Dossier"
            >
              {activeReport && (
                <div>
                  <div className="relative h-56 bg-[#EAE8E1] border-b border-[#E4E2DD]">
                    <ResilientImage
                      src={activeReport.image}
                      alt={activeReport.localAddress}
                      animalType={activeReport.animalType}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex flex-col justify-end p-5">
                      <div className="flex items-center gap-2 text-xs text-white/85 font-mono-tabular">
                        <span>CASE #{activeReport._id.slice(-6).toUpperCase()}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatCityLabel(activeReport.city)}</span>
                      </div>
                      <h3 className="font-display text-xl font-bold text-white mt-1">
                        {activeReport.localAddress}
                      </h3>
                    </div>
                  </div>

                  <div className="p-6 space-y-5">
                    {/* Unboxed Key-Value Telemetry Grid */}
                    <div className="grid grid-cols-2 gap-4 pb-5 border-b border-[#E4E2DD] text-xs">
                      <div>
                        <p className="text-[#575653]">Species &amp; Headcount</p>
                        <p className="font-semibold text-[#141413] mt-0.5">
                          {formatAnimalLabel(activeReport.animalType)} ·{" "}
                          <span className="font-mono-tabular">
                            {activeReport.animalCount}
                          </span>
                        </p>
                      </div>
                      <div>
                        <p className="text-[#575653]">Vaccination Status</p>
                        <p
                          className={`font-semibold mt-0.5 ${
                            activeReport.vaccinationStatus === "UNVACCINATED"
                              ? "text-[#B45309]"
                              : activeReport.vaccinationStatus === "VACCINATED"
                              ? "text-[#1B4332]"
                              : "text-[#141413]"
                          }`}
                        >
                          {formatVaccinationLabel(
                            activeReport.vaccinationStatus
                          )}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#575653]">Dispatch Status</p>
                        <p className="font-semibold text-[#141413] mt-0.5">
                          {formatStatusLabel(activeReport.status)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[#575653]">GeoJSON Coordinates</p>
                        <p className="font-mono-tabular font-medium text-[#141413] mt-0.5">
                          {activeReport.location?.coordinates
                            ? `${activeReport.location.coordinates[1].toFixed(
                                4
                              )}° N, ${activeReport.location.coordinates[0].toFixed(
                                4
                              )}° E`
                            : "Ward Centroid Indexed"}
                        </p>
                      </div>
                    </div>

                    {/* Field Notes */}
                    <div>
                      <h4 className="text-xs font-semibold text-[#575653]">
                        Citizen &amp; Veterinary Field Observation
                      </h4>
                      <p className="text-sm text-[#141413] mt-1.5 leading-relaxed">
                        {activeReport.description}
                      </p>
                      {activeReport.landmark && (
                        <p className="text-xs text-[#575653] mt-2">
                          Nearest Landmark:{" "}
                          <span className="text-[#141413] font-medium">
                            {activeReport.landmark}
                          </span>
                        </p>
                      )}
                    </div>

                    {/* Ingestion & Assignment Metadata */}
                    <div className="pt-4 border-t border-[#E4E2DD] text-xs text-[#575653] space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span>Ingestion Channel</span>
                        <span className="font-mono-tabular text-[#141413]">
                          {activeReport.source === "TWITTER"
                            ? `Twitter/X (${
                                activeReport.reporterHandle || "Public"
                              })`
                            : "Direct Citizen Web Submission"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Assigned Response Officer</span>
                        <span className="font-medium text-[#141413]">
                          {activeReport.assignedTo || "Unassigned · Open Queue"}
                        </span>
                      </div>
                      {activeReport.reporterContact && (
                        <div className="flex items-center justify-between">
                          <span>Verified Reporter Contact</span>
                          <span className="font-mono-tabular text-[#1B4332] font-semibold">
                            {activeReport.reporterContact}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Field Action Controls for Volunteers & Admins */}
                    {currentUser ? (
                      <div className="pt-4 border-t border-[#E4E2DD] space-y-3">
                        <p className="text-xs font-semibold text-[#141413]">
                          Authorized Dispatch Controls ({currentUser.role})
                        </p>

                        {activeReport.status !== "RESOLVED" && (
                          <div className="flex items-center gap-2">
                            <label
                              htmlFor="dossier-assign-select"
                              className="sr-only"
                            >
                              Assign volunteer unit
                            </label>
                            <select
                              id="dossier-assign-select"
                              value={assigneeInput}
                              onChange={(e) => setAssigneeInput(e.target.value)}
                              className="flex-1 px-3 py-2 text-xs bg-[#F8F7F4] border border-[#D5D2C8] rounded-lg text-[#141413]"
                            >
                              <option value="">
                                Assign to me ({currentUser.fullName})
                              </option>
                              {volunteers.map((v) => (
                                <option key={v._id} value={v.fullName}>
                                  {v.fullName}{" "}
                                  {v.city ? `(${v.city})` : ""}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={actionLoadingId === activeReport._id}
                              onClick={async () => {
                                setActionLoadingId(activeReport._id);
                                try {
                                  await onAssignReport(
                                    activeReport._id,
                                    assigneeInput || currentUser.fullName
                                  );
                                } finally {
                                  setActionLoadingId(null);
                                }
                              }}
                              className="px-3.5 py-2 text-xs font-semibold text-[#141413] bg-[#EAE8E1] rounded-lg hover:bg-[#D5D2C8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Assign Unit
                            </button>
                          </div>
                        )}

                        {currentUser.role === "ADMIN" && (
                          <div className="flex items-center gap-2 pt-1">
                            {activeReport.status !== "RESOLVED" && (
                              <button
                                type="button"
                                disabled={actionLoadingId === activeReport._id}
                                onClick={async () => {
                                  setActionLoadingId(activeReport._id);
                                  try {
                                    await onResolveReport(activeReport._id);
                                  } finally {
                                    setActionLoadingId(null);
                                  }
                                }}
                                className="flex-1 px-4 py-2 text-xs font-semibold text-white bg-[#1B4332] rounded-lg hover:bg-[#133124] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                Mark Case Resolved
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={actionLoadingId === activeReport._id}
                              onClick={async () => {
                                setActionLoadingId(activeReport._id);
                                try {
                                  await onDeleteReport(activeReport._id);
                                } finally {
                                  setActionLoadingId(null);
                                }
                              }}
                              className="px-3.5 py-2 text-xs font-semibold text-[#991B1B] bg-[#FEE2E2] rounded-lg hover:bg-[#FECACA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Delete Report
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="pt-4 border-t border-[#E4E2DD] flex items-center justify-between text-xs text-[#575653]">
                        <span>
                          Reporter phone numbers are protected for verified
                          responders.
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </aside>
          </div>
        ) : (
          /* High-Density Tabular Ledger View */
          <div className="mt-8 bg-white border border-[#E4E2DD] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4E2DD] bg-[#F8F7F4] text-[11px] font-semibold text-[#575653]">
                    <th className="py-3 px-4">Case ID</th>
                    <th className="py-3 px-4">City</th>
                    <th className="py-3 px-4">Ward &amp; Local Address</th>
                    <th className="py-3 px-4">Species</th>
                    <th className="py-3 px-4 text-right">Count</th>
                    <th className="py-3 px-4">Vaccination</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Assigned Unit</th>
                    <th className="py-3 px-4 text-right">Logged</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E2DD] text-xs">
                  {reports.map((r) => (
                    <tr
                      key={r._id}
                      onClick={() => {
                        onSelectReport(r);
                        setViewMode("editorial");
                      }}
                      className="hover:bg-[#F8F7F4] transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono-tabular font-medium text-[#575653]">
                        #{r._id.slice(-6).toUpperCase()}
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#141413]">
                        {r.city}
                      </td>
                      <td className="py-3 px-4 text-[#141413] max-w-xs truncate">
                        {r.localAddress}
                      </td>
                      <td className="py-3 px-4 text-[#575653]">
                        {r.animalType}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular font-semibold text-[#141413]">
                        {r.animalCount}
                      </td>
                      <td
                        className={`py-3 px-4 font-medium ${
                          r.vaccinationStatus === "UNVACCINATED"
                            ? "text-[#B45309]"
                            : r.vaccinationStatus === "VACCINATED"
                            ? "text-[#1B4332]"
                            : "text-[#575653]"
                        }`}
                      >
                        {r.vaccinationStatus}
                      </td>
                      <td
                        className={`py-3 px-4 font-semibold ${
                          r.status === "RESOLVED"
                            ? "text-[#1B4332]"
                            : r.status === "ASSIGNED"
                            ? "text-[#1E40AF]"
                            : "text-[#B45309]"
                        }`}
                      >
                        {r.status}
                      </td>
                      <td className="py-3 px-4 text-[#575653]">
                        {r.assignedTo || "—"}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular text-[#575653]">
                        {formatTimestamp(r.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
