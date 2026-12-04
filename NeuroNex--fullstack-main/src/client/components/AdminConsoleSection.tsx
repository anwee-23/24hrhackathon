import React, { useState } from "react";
import { AuthUser, PendingVolunteer, ReportItem } from "../types";
import { ResilientImage } from "./ResilientImage";

interface AdminConsoleSectionProps {
  currentUser: AuthUser | null;
  adminClaimed: boolean;
  requiresEnvPasscode: boolean;
  pendingVolunteers: PendingVolunteer[];
  reports: ReportItem[];
  onAuthSuccess: (user: AuthUser) => Promise<void>;
  onApproveVolunteer: (id: string) => Promise<void>;
  onRejectVolunteer: (id: string) => Promise<void>;
  onResolveReport: (id: string) => Promise<void>;
  onDeleteReport: (id: string) => Promise<void>;
}

export const AdminConsoleSection: React.FC<AdminConsoleSectionProps> = ({
  currentUser,
  adminClaimed,
  requiresEnvPasscode,
  pendingVolunteers,
  reports,
  onAuthSuccess,
  onApproveVolunteer,
  onRejectVolunteer,
  onResolveReport,
  onDeleteReport,
}) => {
  const [adminMode, setAdminMode] = useState<"claim" | "login">(
    adminClaimed ? "login" : "claim"
  );
  const [fullName, setFullName] = useState("BMC-CMC Chief Veterinary Officer");
  const [email, setEmail] = useState("admin@praniseva.odisha.gov.in");
  const [password, setPassword] = useState("");
  const [authStatus, setAuthStatus] = useState<{
    type: "idle" | "loading" | "error" | "success";
    message: string;
  }>({ type: "idle", message: "" });
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string>("");

  const isAdmin = currentUser?.role === "ADMIN";

  const handleClaimOrLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthStatus({ type: "loading", message: "" });

    const endpoint =
      !adminClaimed && adminMode === "claim"
        ? "/api/auth/claim-admin"
        : "/api/auth/login";

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthStatus({
          type: "error",
          message: data.message || "Authentication failed.",
        });
        return;
      }

      setAuthStatus({
        type: "success",
        message: "Admin Console unlocked.",
      });
      await onAuthSuccess(data);
    } catch {
      setAuthStatus({
        type: "error",
        message: "Network error while authenticating.",
      });
    }
  };

  return (
    <section
      id="admin"
      className="py-12 scroll-mt-20 bg-white border-b border-[#E4E2DD]"
      aria-label="Municipal Admin Command Console"
    >
      <div className="max-w-[1360px] mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E4E2DD]">
          <div>
            <p className="text-xs font-semibold text-[#1B4332]">
              04. Municipal Governance &amp; KYC Verification
            </p>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-[#141413] mt-1">
              Twin-City Admin Command Console
            </h2>
          </div>
          <p className="text-xs text-[#575653] max-w-md">
            Protected municipal routes enforce server-side JWT role
            verification. Approve or reject pending volunteer Aadhaar KYC
            submissions and certify incident resolutions.
          </p>
        </div>

        {!isAdmin ? (
          /* First-Run Admin Setup / Claim or Admin Login */
          <div className="mt-8 max-w-xl mx-auto rounded-xl border border-[#E4E2DD] bg-[#F8F7F4] p-6">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#E4E2DD]">
              <div>
                <h3 className="font-display text-lg font-bold text-[#141413]">
                  {!adminClaimed
                    ? "First-Run Municipal Admin Setup"
                    : "Municipal Admin Sign In"}
                </h3>
                <p className="text-xs text-[#575653] mt-0.5">
                  {!adminClaimed
                    ? "Claim the initial Admin session by choosing an admin password for this workspace."
                    : requiresEnvPasscode
                    ? "Enter your configured ADMIN_PASSCODE to unlock the municipal console."
                    : "Sign in with your claimed Municipal Admin credentials."}
                </p>
              </div>
              {adminClaimed && (
                <span className="text-xs font-mono-tabular text-[#1B4332] font-semibold">
                  ADMIN CONFIGURED
                </span>
              )}
            </div>

            <form onSubmit={handleClaimOrLogin} className="space-y-4">
              {!adminClaimed && (
                <div>
                  <label
                    htmlFor="admin-fullname"
                    className="block text-xs font-semibold text-[#141413] mb-1"
                  >
                    Administrator Title / Name
                  </label>
                  <input
                    id="admin-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#D5D2C8] rounded-lg text-[#141413]"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-semibold text-[#141413] mb-1"
                >
                  Official Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#D5D2C8] rounded-lg text-[#141413]"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-[#141413] mb-1"
                >
                  {!adminClaimed
                    ? "Choose Admin Password (min 6 characters)"
                    : "Admin Password"}
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password (min 6 chars)"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-[#D5D2C8] rounded-lg text-[#141413]"
                />
              </div>

              {authStatus.message && (
                <div
                  role="status"
                  className={`p-3 rounded-lg text-xs font-medium ${
                    authStatus.type === "error"
                      ? "bg-[#FEE2E2] text-[#991B1B]"
                      : "bg-[#DCFCE7] text-[#166534]"
                  }`}
                >
                  {authStatus.message}
                </div>
              )}

              <button
                type="submit"
                disabled={authStatus.type === "loading"}
                className="w-full px-4 py-2.5 text-xs font-semibold text-white bg-[#1B4332] rounded-lg hover:bg-[#133124] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {authStatus.type === "loading"
                  ? "Authenticating..."
                  : !adminClaimed
                  ? "Claim Admin Workspace & Sign In"
                  : "Unlock Admin Command Console"}
              </button>
            </form>
          </div>
        ) : (
          /* Authenticated Admin Workspace */
          <div className="pt-8 space-y-10">
            {feedbackBanner && (
              <div
                role="status"
                className="p-3.5 rounded-lg bg-[#DCFCE7] border border-[#BBF7D0] text-xs font-medium text-[#166534] flex items-center justify-between"
              >
                <span>{feedbackBanner}</span>
                <button
                  type="button"
                  onClick={() => setFeedbackBanner("")}
                  className="underline font-semibold ml-4 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* 1. Pending Volunteer KYC Verification Queue */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#141413]">
                    Pending Volunteer KYC Verification Queue
                  </h3>
                  <p className="text-xs text-[#575653]">
                    Review submitted Aadhaar / Government ID credentials from{" "}
                    <span className="font-mono-tabular">
                      GET /api/admin/users/pending
                    </span>
                  </p>
                </div>
                <span
                  className="text-xs font-mono-tabular font-semibold text-[#141413]"
                  data-testid="pending-volunteer-count"
                >
                  {pendingVolunteers.length} Pending Review
                </span>
              </div>

              {pendingVolunteers.length === 0 ? (
                <div className="p-8 rounded-xl border border-[#E4E2DD] bg-[#F8F7F4] text-center text-xs text-[#575653]">
                  All pending volunteer KYC applications have been processed.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {pendingVolunteers.map((applicant) => (
                    <div
                      key={applicant._id}
                      className="rounded-xl border border-[#E4E2DD] bg-[#F8F7F4] overflow-hidden flex flex-col justify-between"
                    >
                      <div className="p-5">
                        <div className="flex items-center justify-between text-xs text-[#575653]">
                          <span className="font-mono-tabular">
                            APPLICANT #{applicant._id.slice(-6).toUpperCase()}
                          </span>
                          <span className="font-mono-tabular">
                            {new Date(applicant.createdAt).toLocaleDateString(
                              "en-IN",
                              {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              }
                            )}
                          </span>
                        </div>
                        <h4 className="font-display text-lg font-bold text-[#141413] mt-1">
                          {applicant.fullName}
                        </h4>
                        <p className="text-xs text-[#575653]">
                          {applicant.email}
                        </p>

                        <div className="mt-4 h-40 rounded-lg border border-[#D5D2C8] bg-white overflow-hidden">
                          <ResilientImage
                            src={applicant.adharPic}
                            alt={`KYC ID document for ${applicant.fullName}`}
                            className="w-full h-full object-contain"
                          />
                        </div>
                      </div>

                      <div className="px-5 py-3.5 bg-white border-t border-[#E4E2DD] flex items-center justify-end gap-3">
                        <button
                          type="button"
                          disabled={busyId === applicant._id}
                          onClick={async () => {
                            setBusyId(applicant._id);
                            try {
                              await onRejectVolunteer(applicant._id);
                              setFeedbackBanner(
                                `Rejected and removed application for ${applicant.fullName}.`
                              );
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="px-3.5 py-2 text-xs font-semibold text-[#991B1B] bg-[#FEE2E2] rounded-lg hover:bg-[#FECACA] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Reject Application
                        </button>
                        <button
                          type="button"
                          disabled={busyId === applicant._id}
                          onClick={async () => {
                            setBusyId(applicant._id);
                            try {
                              await onApproveVolunteer(applicant._id);
                              setFeedbackBanner(
                                `Approved ${applicant.fullName} as an active Twin-City Volunteer.`
                              );
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="px-4 py-2 text-xs font-semibold text-white bg-[#1B4332] rounded-lg hover:bg-[#133124] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Approve Volunteer
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Municipal Incident Resolution & Triage Table */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#141413]">
                    Municipal Dispatch Resolution Ledger
                  </h3>
                  <p className="text-xs text-[#575653]">
                    Certify completed field vaccinations/rescues (
                    <span className="font-mono-tabular">
                      PATCH /api/admin/reports/:id/resolve
                    </span>
                    ) or purge invalid entries.
                  </p>
                </div>
                <span className="text-xs font-mono-tabular text-[#575653]">
                  {reports.length} Total Records
                </span>
              </div>

              <div className="rounded-xl border border-[#E4E2DD] bg-white overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E4E2DD] bg-[#F8F7F4] text-[11px] font-semibold text-[#575653]">
                        <th className="py-3 px-4">Case ID</th>
                        <th className="py-3 px-4">City</th>
                        <th className="py-3 px-4">Ward Address</th>
                        <th className="py-3 px-4">Species</th>
                        <th className="py-3 px-4">ARV Status</th>
                        <th className="py-3 px-4">Current State</th>
                        <th className="py-3 px-4 text-right">Admin Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E4E2DD] text-xs">
                      {reports.map((report) => (
                        <tr key={report._id} className="hover:bg-[#F8F7F4]">
                          <td className="py-3 px-4 font-mono-tabular text-[#575653]">
                            #{report._id.slice(-6).toUpperCase()}
                          </td>
                          <td className="py-3 px-4 font-semibold text-[#141413]">
                            {report.city}
                          </td>
                          <td className="py-3 px-4 text-[#141413] max-w-xs truncate">
                            {report.localAddress}
                          </td>
                          <td className="py-3 px-4 font-mono-tabular text-[#575653]">
                            {report.animalType} ({report.animalCount})
                          </td>
                          <td className="py-3 px-4 text-[#575653]">
                            {report.vaccinationStatus}
                          </td>
                          <td
                            className={`py-3 px-4 font-semibold ${
                              report.status === "RESOLVED"
                                ? "text-[#1B4332]"
                                : report.status === "ASSIGNED"
                                ? "text-[#1E40AF]"
                                : "text-[#B45309]"
                            }`}
                          >
                            {report.status}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              {report.status !== "RESOLVED" && (
                                <button
                                  type="button"
                                  disabled={busyId === report._id}
                                  onClick={async () => {
                                    setBusyId(report._id);
                                    try {
                                      await onResolveReport(report._id);
                                      setFeedbackBanner(
                                        `Case #${report._id
                                          .slice(-6)
                                          .toUpperCase()} certified as RESOLVED.`
                                      );
                                    } finally {
                                      setBusyId(null);
                                    }
                                  }}
                                  aria-label={`Resolve case at ${report.localAddress}`}
                                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#1B4332] rounded hover:bg-[#133124] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  Resolve
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={busyId === report._id}
                                onClick={async () => {
                                  setBusyId(report._id);
                                  try {
                                    await onDeleteReport(report._id);
                                    setFeedbackBanner(
                                      `Deleted case #${report._id
                                        .slice(-6)
                                        .toUpperCase()}.`
                                    );
                                  } finally {
                                    setBusyId(null);
                                  }
                                }}
                                aria-label={`Delete case at ${report.localAddress}`}
                                className="px-2.5 py-1.5 text-xs font-semibold text-[#991B1B] bg-[#FEE2E2] rounded hover:bg-[#FECACA] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
