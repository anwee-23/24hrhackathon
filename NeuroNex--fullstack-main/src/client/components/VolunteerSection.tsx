import React, { useState } from "react";
import { ActiveVolunteer, AuthUser } from "../types";

interface VolunteerSectionProps {
  volunteers: ActiveVolunteer[];
  currentUser: AuthUser | null;
  onSignupSuccess: () => Promise<void>;
  onLoginSuccess: (user: AuthUser) => void;
}

const buildSampleKycCardDataUri = (name: string) => {
  const cleanName = (name || "FIELD VOLUNTEER").toUpperCase().slice(0, 28);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="280" viewBox="0 0 480 280">
    <rect width="480" height="280" rx="12" fill="#F4F3EE" stroke="#D5D2C8" stroke-width="2"/>
    <rect x="0" y="0" width="480" height="44" fill="#1B4332"/>
    <text x="24" y="28" font-family="monospace" font-size="13" font-weight="600" fill="#FFFFFF">GOVT OF ODISHA · CITIZEN KYC VERIFICATION</text>
    <rect x="24" y="68" width="96" height="116" rx="6" fill="#E4E2DD" stroke="#C8C4B8"/>
    <circle cx="72" cy="112" r="22" fill="#8C887B"/>
    <path d="M40 168 C40 144 104 144 104 168" fill="#8C887B"/>
    <text x="144" y="92" font-family="sans-serif" font-size="11" fill="#6E6D68">VERIFIED APPLICANT</text>
    <text x="144" y="114" font-family="sans-serif" font-size="16" font-weight="700" fill="#141413">${cleanName}</text>
    <text x="144" y="148" font-family="sans-serif" font-size="11" fill="#6E6D68">JURISDICTION</text>
    <text x="144" y="168" font-family="sans-serif" font-size="14" font-weight="600" fill="#141413">BHUBANESWAR / CUTTACK</text>
    <text x="24" y="246" font-family="monospace" font-size="11" fill="#575653">AADHAAR / MUNICIPAL ID CREDENTIAL · AUTHENTICATED UPLOAD</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

export const VolunteerSection: React.FC<VolunteerSectionProps> = ({
  volunteers,
  currentUser,
  onSignupSuccess,
  onLoginSuccess,
}) => {
  const [activeTab, setActiveTab] = useState<"apply" | "login">("apply");

  // Volunteer Signup State (POST /api/auth/signup)
  const [fullName, setFullName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [adharPic, setAdharPic] = useState("");
  const [signupStatus, setSignupStatus] = useState<{
    type: "idle" | "loading" | "success" | "error";
    message: string;
  }>({ type: "idle", message: "" });

  // Volunteer Login State (POST /api/auth/login)
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginStatus, setLoginStatus] = useState<{
    type: "idle" | "loading" | "error" | "success";
    message: string;
  }>({ type: "idle", message: "" });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setAdharPic(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleVolunteerSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupStatus({ type: "loading", message: "" });

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: signupEmail.trim(),
          password: signupPassword,
          adharPic,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSignupStatus({
          type: "error",
          message: data.message || "Failed to submit volunteer application.",
        });
        return;
      }

      setSignupStatus({
        type: "success",
        message:
          data.message ||
          "Application submitted to PendingUser queue. An Admin can now approve your KYC credential in the Admin Console.",
      });
      setFullName("");
      setSignupEmail("");
      setSignupPassword("");
      setAdharPic("");
      await onSignupSuccess();
    } catch {
      setSignupStatus({
        type: "error",
        message: "Network error while submitting application.",
      });
    }
  };

  const handleVolunteerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginStatus({ type: "loading", message: "" });

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({
          email: loginEmail.trim(),
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginStatus({
          type: "error",
          message: data.message || "Unable to sign in.",
        });
        return;
      }

      setLoginStatus({
        type: "success",
        message: `Signed in as ${data.fullName} (${data.role})`,
      });
      onLoginSuccess(data);
    } catch {
      setLoginStatus({
        type: "error",
        message: "Network error during sign in.",
      });
    }
  };

  return (
    <section
      id="volunteers"
      className="py-12 scroll-mt-20 border-b border-[#E4E2DD] bg-[#F8F7F4]"
      aria-label="Volunteer Registry and KYC Onboarding"
    >
      <div className="max-w-[1360px] mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E4E2DD]">
          <div>
            <p className="text-xs font-semibold text-[#1B4332]">
              03. Verified Responder Network
            </p>
            <h2 className="font-display text-2xl md:text-3xl font-bold text-[#141413] mt-1">
              Field Volunteer Registry &amp; KYC Onboarding
            </h2>
          </div>
          <p className="text-xs text-[#575653] max-w-md">
            Every volunteer undergoes Aadhaar or Municipal ID verification and
            administrator approval before accessing citizen contact numbers or
            claiming field dispatches.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8 items-start">
          {/* Left 7 Cols: Active Verified Volunteer Directory */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#141413]">
                Active Twin-City Veterinary &amp; Field Responders
              </h3>
              <span className="text-xs font-mono-tabular text-[#575653]">
                {volunteers.length} Verified Units
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {volunteers.map((vol) => (
                <div
                  key={vol._id}
                  className="p-5 rounded-xl bg-white border border-[#E4E2DD] flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-1.5 text-xs text-[#575653]">
                      <span className="font-semibold text-[#1B4332]">
                        {vol.city || "ODISHA CORRIDOR"}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{vol.role}</span>
                    </div>
                    <h4 className="font-display text-base font-bold text-[#141413] mt-1">
                      {vol.fullName}
                    </h4>
                    <p className="text-xs text-[#575653] mt-1">
                      {vol.specialization ||
                        "Street Triage & Vaccination Support"}
                    </p>
                    {vol.wardZone && (
                      <p className="text-xs text-[#3F3E3C] mt-2">
                        Beat: {vol.wardZone}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#F0EFEA] flex items-center justify-between text-xs text-[#575653]">
                    <span className="truncate max-w-[180px]">{vol.email}</span>
                    {typeof vol.completedCases === "number" && (
                      <span className="font-mono-tabular font-semibold text-[#141413]">
                        {vol.completedCases} cases
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right 5 Cols: Volunteer Application & Sign-In Card */}
          <div className="lg:col-span-5 rounded-xl bg-white border border-[#E4E2DD] p-6">
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#E4E2DD]">
              <h3 className="font-display text-lg font-bold text-[#141413]">
                Responder Portal
              </h3>
              <div
                className="flex items-center gap-1 p-1 bg-[#EAE8E1] rounded-lg"
                role="group"
                aria-label="Responder portal mode"
              >
                <button
                  type="button"
                  onClick={() => setActiveTab("apply")}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === "apply"
                      ? "bg-white text-[#141413] shadow-xs"
                      : "text-[#575653] hover:text-[#141413]"
                  }`}
                >
                  Apply (KYC)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("login")}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === "login"
                      ? "bg-white text-[#141413] shadow-xs"
                      : "text-[#575653] hover:text-[#141413]"
                  }`}
                >
                  Responder Sign In
                </button>
              </div>
            </div>

            {activeTab === "apply" ? (
              <form onSubmit={handleVolunteerSignup} className="space-y-4">
                <div>
                  <label
                    htmlFor="vol-fullname"
                    className="block text-xs font-semibold text-[#141413] mb-1"
                  >
                    Full Legal Name (as on Aadhaar / Municipal ID)
                  </label>
                  <input
                    id="vol-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Dr. Rajeshwari Panda"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#D5D2C8] rounded-lg text-[#141413]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="vol-email"
                    className="block text-xs font-semibold text-[#141413] mb-1"
                  >
                    Email Address
                  </label>
                  <input
                    id="vol-email"
                    type="email"
                    required
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    placeholder="rajeshwari@odishavet.org"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#D5D2C8] rounded-lg text-[#141413]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="vol-password"
                    className="block text-xs font-semibold text-[#141413] mb-1"
                  >
                    Account Password (min 6 characters)
                  </label>
                  <input
                    id="vol-password"
                    type="password"
                    required
                    minLength={6}
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#D5D2C8] rounded-lg text-[#141413]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      htmlFor="vol-aadhaar-upload"
                      className="block text-xs font-semibold text-[#141413]"
                    >
                      Aadhaar / Government ID Verification Image
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setAdharPic(buildSampleKycCardDataUri(fullName))
                      }
                      className="text-xs font-semibold text-[#1B4332] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Generate Sample KYC ID
                    </button>
                  </div>
                  <input
                    id="vol-aadhaar-upload"
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="w-full text-xs text-[#575653] file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#EAE8E1] file:text-[#141413] hover:file:bg-[#D5D2C8]"
                  />
                  {adharPic && (
                    <div className="mt-2 rounded-lg overflow-hidden border border-[#D5D2C8] h-28 bg-[#F8F7F4]">
                      <img
                        src={adharPic}
                        alt="Uploaded Aadhaar KYC credential preview"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  )}
                </div>

                {signupStatus.message && (
                  <div
                    role="status"
                    className={`p-3 rounded-lg text-xs font-medium ${
                      signupStatus.type === "error"
                        ? "bg-[#FEE2E2] text-[#991B1B]"
                        : "bg-[#DCFCE7] text-[#166534]"
                    }`}
                  >
                    {signupStatus.message}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={signupStatus.type === "loading"}
                  className="w-full px-4 py-2.5 text-xs font-semibold text-white bg-[#1B4332] rounded-lg hover:bg-[#133124] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {signupStatus.type === "loading"
                    ? "Encrypting & Submitting KYC..."
                    : "Submit Volunteer Application"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVolunteerLogin} className="space-y-4">
                {currentUser && (
                  <div className="p-3 rounded-lg bg-[#DCFCE7] text-[#166534] text-xs">
                    Currently authenticated as{" "}
                    <strong>{currentUser.fullName}</strong> ({currentUser.role}
                    ).
                  </div>
                )}

                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-semibold text-[#141413] mb-1"
                  >
                    Registered Email
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="volunteer@odishavet.org"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#D5D2C8] rounded-lg text-[#141413]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold text-[#141413] mb-1"
                  >
                    Password
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#D5D2C8] rounded-lg text-[#141413]"
                  />
                </div>

                {loginStatus.message && (
                  <div
                    role="status"
                    className={`p-3 rounded-lg text-xs font-medium ${
                      loginStatus.type === "error"
                        ? "bg-[#FEE2E2] text-[#991B1B]"
                        : "bg-[#DCFCE7] text-[#166534]"
                    }`}
                  >
                    {loginStatus.message}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loginStatus.type === "loading"}
                  className="w-full px-4 py-2.5 text-xs font-semibold text-white bg-[#1B4332] rounded-lg hover:bg-[#133124] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {loginStatus.type === "loading"
                    ? "Verifying Credentials..."
                    : "Sign In to Responder Account"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
