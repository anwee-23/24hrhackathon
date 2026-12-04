import React, { useState, useEffect, useMemo, useCallback } from "react";
import { TopBar, ActiveSection } from "./components/TopBar";
import { HeroSection } from "./components/HeroSection";
import { DispatchFeed } from "./components/DispatchFeed";
import { SpatialMapSection } from "./components/SpatialMapSection";
import { VolunteerSection } from "./components/VolunteerSection";
import { AdminConsoleSection } from "./components/AdminConsoleSection";
import { ReportModal } from "./components/ReportModal";
import {
  ActiveVolunteer,
  AuthUser,
  CityType,
  PendingVolunteer,
  ReportFilterState,
  ReportItem,
} from "./types";
import { computeDispatchMetrics, filterReports } from "./utils/dispatchRules";

export const App: React.FC = () => {
  const [activeSection, setActiveSection] = useState<ActiveSection>("feed");
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [isLoadingReports, setIsLoadingReports] = useState<boolean>(true);
  const [selectedReport, setSelectedReport] = useState<ReportItem | null>(null);

  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [adminClaimed, setAdminClaimed] = useState<boolean>(false);
  const [requiresEnvPasscode, setRequiresEnvPasscode] =
    useState<boolean>(false);

  const [volunteers, setVolunteers] = useState<ActiveVolunteer[]>([]);
  const [pendingVolunteers, setPendingVolunteers] = useState<
    PendingVolunteer[]
  >([]);

  const [filters, setFilters] = useState<ReportFilterState>({
    city: "ALL",
    status: "ALL",
    animalType: "ALL",
    vaccinationStatus: "ALL",
    searchQuery: "",
  });

  // Report Modal State
  const [isReportModalOpen, setIsReportModalOpen] = useState<boolean>(false);
  const [modalCoords, setModalCoords] = useState<{
    city: CityType;
    lat: string;
    lng: string;
  }>({
    city: "BHUBANESWAR",
    lat: "20.2961",
    lng: "85.8245",
  });

  const buildAuthHeaders = useCallback(
    (extra: Record<string, string> = {}) => {
      const headers: Record<string, string> = {
        "X-Requested-With": "XMLHttpRequest",
        ...extra,
      };
      if (authToken) {
        headers["Authorization"] = `Bearer ${authToken}`;
      }
      return headers;
    },
    [authToken]
  );

  const fetchReports = useCallback(async () => {
    try {
      const res = await fetch("/api/reports?limit=100", {
        headers: buildAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        const list: ReportItem[] = Array.isArray(data.reports)
          ? data.reports
          : [];
        setReports(list);
        setSelectedReport((prev) => {
          if (!prev) return list[0] || null;
          return list.find((r) => r._id === prev._id) || list[0] || null;
        });
      }
    } catch (err) {
      console.error("Failed to fetch reports:", err);
    } finally {
      setIsLoadingReports(false);
    }
  }, [buildAuthHeaders]);

  const fetchBootstrapAndRoster = useCallback(async () => {
    try {
      const [bootRes, volRes] = await Promise.all([
        fetch("/api/auth/bootstrap"),
        fetch("/api/auth/volunteers"),
      ]);
      if (bootRes.ok) {
        const boot = await bootRes.json();
        setAdminClaimed(Boolean(boot.adminClaimed));
        setRequiresEnvPasscode(Boolean(boot.requiresEnvPasscode));
      }
      if (volRes.ok) {
        const volList = await volRes.json();
        if (Array.isArray(volList)) {
          setVolunteers(volList);
        }
      }
    } catch (err) {
      console.error("Failed to fetch bootstrap status:", err);
    }
  }, []);

  const fetchPendingVolunteers = useCallback(
    async (tokenOverride?: string) => {
      const activeTok = tokenOverride || authToken;
      try {
        const headers: Record<string, string> = {
          "X-Requested-With": "XMLHttpRequest",
        };
        if (activeTok) {
          headers["Authorization"] = `Bearer ${activeTok}`;
        }
        const res = await fetch("/api/admin/users/pending", { headers });
        if (res.ok) {
          const list = await res.json();
          if (Array.isArray(list)) {
            setPendingVolunteers(list);
          }
        }
      } catch (err) {
        console.error("Failed to fetch pending users:", err);
      }
    },
    [authToken]
  );

  useEffect(() => {
    fetchReports();
    fetchBootstrapAndRoster();
  }, [fetchReports, fetchBootstrapAndRoster]);

  const filteredReports = useMemo(
    () => filterReports(reports, filters),
    [reports, filters]
  );

  const metrics = useMemo(() => computeDispatchMetrics(reports), [reports]);

  const handleUpdateFilters = (next: Partial<ReportFilterState>) => {
    setFilters((prev) => ({ ...prev, ...next }));
  };

  const handleResetFilters = () => {
    setFilters({
      city: "ALL",
      status: "ALL",
      animalType: "ALL",
      vaccinationStatus: "ALL",
      searchQuery: "",
    });
  };

  const handleAuthSuccess = async (user: AuthUser) => {
    setCurrentUser(user);
    if (user.token) {
      setAuthToken(user.token);
    }
    await fetchBootstrapAndRoster();
    await fetchReports();
    if (user.role === "ADMIN") {
      await fetchPendingVolunteers(user.token);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: buildAuthHeaders(),
      });
    } finally {
      setCurrentUser(null);
      setAuthToken(null);
      setPendingVolunteers([]);
      fetchReports();
    }
  };

  const handleAssignReport = async (
    reportId: string,
    volunteerName: string
  ) => {
    const res = await fetch(`/api/reports/${reportId}/assign`, {
      method: "PATCH",
      headers: buildAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ assignedTo: volunteerName }),
    });
    if (res.ok) {
      await fetchReports();
    }
  };

  const handleResolveReport = async (reportId: string) => {
    const res = await fetch(`/api/admin/reports/${reportId}/resolve`, {
      method: "PATCH",
      headers: buildAuthHeaders(),
    });
    if (res.ok) {
      await fetchReports();
    }
  };

  const handleDeleteReport = async (reportId: string) => {
    const res = await fetch(`/api/admin/reports/${reportId}`, {
      method: "DELETE",
      headers: buildAuthHeaders(),
    });
    if (res.ok) {
      await fetchReports();
    }
  };

  const handleApproveVolunteer = async (userId: string) => {
    const res = await fetch(`/api/admin/users/${userId}/approve`, {
      method: "POST",
      headers: buildAuthHeaders(),
    });
    if (res.ok) {
      await fetchPendingVolunteers();
      await fetchBootstrapAndRoster();
    }
  };

  const handleRejectVolunteer = async (userId: string) => {
    const res = await fetch(`/api/admin/users/${userId}/reject`, {
      method: "DELETE",
      headers: buildAuthHeaders(),
    });
    if (res.ok) {
      await fetchPendingVolunteers();
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F4] text-[#141413]">
      <TopBar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onOpenReportModal={() => {
          setModalCoords({
            city: "BHUBANESWAR",
            lat: "20.2961",
            lng: "85.8245",
          });
          setIsReportModalOpen(true);
        }}
      />

      <main className="flex-1">
        <HeroSection
          metrics={metrics}
          currentUser={currentUser}
          onOpenReportModal={() => {
            setModalCoords({
              city: "BHUBANESWAR",
              lat: "20.2961",
              lng: "85.8245",
            });
            setIsReportModalOpen(true);
          }}
          onNavigateSection={setActiveSection}
          onLogout={handleLogout}
        />

        <DispatchFeed
          reports={filteredReports}
          isLoading={isLoadingReports}
          filters={filters}
          selectedReport={selectedReport}
          currentUser={currentUser}
          volunteers={volunteers}
          onUpdateFilters={handleUpdateFilters}
          onResetFilters={handleResetFilters}
          onSelectReport={setSelectedReport}
          onOpenReportModal={() => setIsReportModalOpen(true)}
          onAssignReport={handleAssignReport}
          onResolveReport={handleResolveReport}
          onDeleteReport={handleDeleteReport}
        />

        <SpatialMapSection
          reports={filteredReports}
          selectedReport={selectedReport}
          onSelectReport={setSelectedReport}
          onOpenReportAtCoords={(city, lat, lng) => {
            setModalCoords({ city, lat, lng });
            setIsReportModalOpen(true);
          }}
        />

        <VolunteerSection
          volunteers={volunteers}
          currentUser={currentUser}
          onSignupSuccess={async () => {
            if (currentUser?.role === "ADMIN") {
              await fetchPendingVolunteers();
            }
          }}
          onLoginSuccess={(user) => {
            handleAuthSuccess(user);
          }}
        />

        <AdminConsoleSection
          currentUser={currentUser}
          adminClaimed={adminClaimed}
          requiresEnvPasscode={requiresEnvPasscode}
          pendingVolunteers={pendingVolunteers}
          reports={reports}
          onAuthSuccess={handleAuthSuccess}
          onApproveVolunteer={handleApproveVolunteer}
          onRejectVolunteer={handleRejectVolunteer}
          onResolveReport={handleResolveReport}
          onDeleteReport={handleDeleteReport}
        />
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="bg-[#F8F7F4] border-t border-[#E4E2DD] py-8">
        <div className="max-w-[1360px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#575653]">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-[#141413]">
              PraniSeva Odisha
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Bhubaneswar (BMC) &amp; Cuttack (CMC) Civic Animal Welfare
              Dispatch
            </span>
          </div>
          <div className="flex items-center gap-4">
            <a href="#feed" className="hover:text-[#141413]">
              Dispatch Feed
            </a>
            <a href="#map" className="hover:text-[#141413]">
              Spatial Map
            </a>
            <a href="#volunteers" className="hover:text-[#141413]">
              Volunteer KYC
            </a>
            <a href="#admin" className="hover:text-[#141413]">
              Admin Console
            </a>
          </div>
        </div>
      </footer>

      <ReportModal
        isOpen={isReportModalOpen}
        initialCity={modalCoords.city}
        initialLat={modalCoords.lat}
        initialLng={modalCoords.lng}
        onClose={() => setIsReportModalOpen(false)}
        onReportCreated={(newReport) => {
          setReports((prev) => [newReport, ...prev]);
          setSelectedReport(newReport);
        }}
      />
    </div>
  );
};

export default App;
