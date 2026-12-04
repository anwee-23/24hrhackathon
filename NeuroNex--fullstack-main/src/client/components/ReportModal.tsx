import React, { useState, useEffect } from "react";
import {
  AnimalType,
  CityType,
  NewReportDraft,
  ReportItem,
  VaccinationStatus,
} from "../types";
import { validateReportDraft } from "../utils/dispatchRules";

interface ReportModalProps {
  isOpen: boolean;
  initialCity?: CityType;
  initialLat?: string;
  initialLng?: string;
  onClose: () => void;
  onReportCreated: (report: ReportItem) => void;
}

const FIELD_PHOTO_PRESETS = [
  {
    label: "Indie Dog Sighting",
    url: "/src/assets/images/report_dog_saheed_nagar_1796368396657.jpg",
  },
  {
    label: "Stray Cattle Sighting",
    url: "/src/assets/images/report_cattle_cuttack_1796368398430.jpg",
  },
  {
    label: "Stray Cat Sighting",
    url: "/src/assets/images/report_cat_patia_1796368398690.jpg",
  },
];

export const ReportModal: React.FC<ReportModalProps> = ({
  isOpen,
  initialCity = "BHUBANESWAR",
  initialLat = "20.2961",
  initialLng = "85.8245",
  onClose,
  onReportCreated,
}) => {
  const [draft, setDraft] = useState<NewReportDraft>({
    city: initialCity,
    localAddress: "",
    landmark: "",
    animalType: "DOG",
    animalCount: 1,
    vaccinationStatus: "UNVACCINATED",
    description: "",
    image: FIELD_PHOTO_PRESETS[0].url,
    latitude: initialLat,
    longitude: initialLng,
    reporterContact: "",
  });

  const [errorMsg, setErrorMsg] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setDraft((prev) => ({
        ...prev,
        city: initialCity,
        latitude: initialLat,
        longitude: initialLng,
      }));
      setErrorMsg("");
    }
  }, [isOpen, initialCity, initialLat, initialLng]);

  if (!isOpen) return null;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setDraft((prev) => ({ ...prev, image: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const validation = validateReportDraft(draft);
    if (!validation.valid) {
      setErrorMsg(validation.error || "Please check all required fields.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Requested-With": "XMLHttpRequest",
        },
        body: JSON.stringify({
          ...draft,
          animalCount: Number(draft.animalCount),
          latitude: draft.latitude ? Number(draft.latitude) : undefined,
          longitude: draft.longitude ? Number(draft.longitude) : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.message || "Unable to submit sighting report.");
        return;
      }

      onReportCreated(data);
      onClose();
    } catch {
      setErrorMsg("Network error while submitting report.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="w-full max-w-2xl rounded-xl bg-white border border-[#E4E2DD] shadow-xl overflow-hidden my-8">
        <div className="px-6 py-4 bg-[#F8F7F4] border-b border-[#E4E2DD] flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-[#1B4332]">
              Public Citizen Dispatch Form · POST /api/reports
            </p>
            <h2
              id="report-modal-title"
              className="font-display text-xl font-bold text-[#141413]"
            >
              Report Stray Animal Sighting or Medical Need
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report modal"
            className="px-3 py-1.5 text-xs font-semibold text-[#575653] hover:text-[#141413] bg-[#EAE8E1] rounded-md cursor-pointer"
          >
            Close
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="modal-city"
                className="block text-xs font-semibold text-[#141413] mb-1"
              >
                Municipal Jurisdiction *
              </label>
              <select
                id="modal-city"
                value={draft.city}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    city: e.target.value as CityType,
                  }))
                }
                className="w-full px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#D5D2C8] rounded-lg text-[#141413]"
              >
                <option value="BHUBANESWAR">Bhubaneswar (BMC)</option>
                <option value="CUTTACK">Cuttack (CMC)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="modal-animal-type"
                className="block text-xs font-semibold text-[#141413] mb-1"
              >
                Animal Category *
              </label>
              <select
                id="modal-animal-type"
                value={draft.animalType}
                onChange={(e) => {
                  const nextType = e.target.value as AnimalType;
                  const presetImg =
                    nextType === "COW"
                      ? FIELD_PHOTO_PRESETS[1].url
                      : nextType === "CAT"
                      ? FIELD_PHOTO_PRESETS[2].url
                      : FIELD_PHOTO_PRESETS[0].url;
                  setDraft((prev) => ({
                    ...prev,
                    animalType: nextType,
                    image: presetImg,
                  }));
                }}
                className="w-full px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#D5D2C8] rounded-lg text-[#141413]"
              >
                <option value="DOG">Canine (Indie Dog)</option>
                <option value="COW">Bovine (Stray Cattle)</option>
                <option value="CAT">Feline (Cat)</option>
                <option value="OTHER">Other Species</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-8">
              <label
                htmlFor="modal-address"
                className="block text-xs font-semibold text-[#141413] mb-1"
              >
                Street / Ward Local Address *
              </label>
              <input
                id="modal-address"
                type="text"
                required
                value={draft.localAddress}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    localAddress: e.target.value,
                  }))
                }
                placeholder="e.g. Ward 34, Satyanagar Main Road near Kali Temple"
                className="w-full px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#D5D2C8] rounded-lg text-[#141413]"
              />
            </div>

            <div className="sm:col-span-4">
              <label
                htmlFor="modal-landmark"
                className="block text-xs font-semibold text-[#141413] mb-1"
              >
                Nearest Landmark
              </label>
              <input
                id="modal-landmark"
                type="text"
                value={draft.landmark}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, landmark: e.target.value }))
                }
                placeholder="e.g. Opposite BMC Park"
                className="w-full px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#D5D2C8] rounded-lg text-[#141413]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="modal-count"
                className="block text-xs font-semibold text-[#141413] mb-1"
              >
                Animal Headcount *
              </label>
              <input
                id="modal-count"
                type="number"
                min={1}
                max={100}
                required
                value={draft.animalCount}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    animalCount: Number(e.target.value),
                  }))
                }
                className="w-full px-3.5 py-2 text-sm font-mono-tabular bg-[#F8F7F4] border border-[#D5D2C8] rounded-lg text-[#141413]"
              />
            </div>

            <div>
              <label
                htmlFor="modal-vaccination"
                className="block text-xs font-semibold text-[#141413] mb-1"
              >
                Vaccination Status
              </label>
              <select
                id="modal-vaccination"
                value={draft.vaccinationStatus}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    vaccinationStatus: e.target.value as VaccinationStatus,
                  }))
                }
                className="w-full px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#D5D2C8] rounded-lg text-[#141413]"
              >
                <option value="UNVACCINATED">Unvaccinated (No Ear Notch)</option>
                <option value="UNKNOWN">Unknown / Unverified</option>
                <option value="VACCINATED">Vaccinated (Ear-Notched)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="modal-contact"
                className="block text-xs font-semibold text-[#141413] mb-1"
              >
                Reporter Phone (Optional)
              </label>
              <input
                id="modal-contact"
                type="tel"
                value={draft.reporterContact}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    reporterContact: e.target.value,
                  }))
                }
                placeholder="+91 94370 XXXXX"
                className="w-full px-3.5 py-2 text-sm font-mono-tabular bg-[#F8F7F4] border border-[#D5D2C8] rounded-lg text-[#141413]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="modal-lat"
                className="block text-xs font-semibold text-[#141413] mb-1"
              >
                Latitude (GeoJSON)
              </label>
              <input
                id="modal-lat"
                type="text"
                value={draft.latitude}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, latitude: e.target.value }))
                }
                className="w-full px-3.5 py-2 text-xs font-mono-tabular bg-[#F8F7F4] border border-[#D5D2C8] rounded-lg text-[#141413]"
              />
            </div>

            <div>
              <label
                htmlFor="modal-lng"
                className="block text-xs font-semibold text-[#141413] mb-1"
              >
                Longitude (GeoJSON)
              </label>
              <input
                id="modal-lng"
                type="text"
                value={draft.longitude}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, longitude: e.target.value }))
                }
                className="w-full px-3.5 py-2 text-xs font-mono-tabular bg-[#F8F7F4] border border-[#D5D2C8] rounded-lg text-[#141413]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="modal-description"
              className="block text-xs font-semibold text-[#141413] mb-1"
            >
              Condition &amp; Field Description *
            </label>
            <textarea
              id="modal-description"
              rows={3}
              required
              value={draft.description}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, description: e.target.value }))
              }
              placeholder="Describe animal behavior, visible injuries, pack size, or vaccination requirement..."
              className="w-full px-3.5 py-2 text-sm bg-[#F8F7F4] border border-[#D5D2C8] rounded-lg text-[#141413]"
            />
          </div>

          <div>
            <label
              htmlFor="modal-photo-upload"
              className="block text-xs font-semibold text-[#141413] mb-1"
            >
              Field Photo Upload (or select a preset reference)
            </label>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              {FIELD_PHOTO_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({ ...prev, image: preset.url }))
                  }
                  className={`px-2.5 py-1 text-xs rounded border cursor-pointer ${
                    draft.image === preset.url
                      ? "bg-[#1B4332] text-white border-[#1B4332]"
                      : "bg-[#F8F7F4] text-[#575653] border-[#D5D2C8]"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <input
              id="modal-photo-upload"
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="w-full text-xs text-[#575653] file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-[#EAE8E1] file:text-[#141413]"
            />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-[#FEE2E2] text-[#991B1B] text-xs font-medium"
            >
              {errorMsg}
            </div>
          )}

          <div className="pt-3 border-t border-[#E4E2DD] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#575653] bg-[#F0EFEA] rounded-lg hover:bg-[#E4E2DD] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-[#1B4332] rounded-lg hover:bg-[#133124] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isSubmitting ? "Submitting Dispatch..." : "Submit Field Report"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
