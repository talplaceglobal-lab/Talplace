
"use client";

import { useRef, useState } from "react";
import {
  ShieldAlert,
  UserRound,
  Building2,
  ChevronDown,
  Upload,
  X,
  FileText,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  LockKeyhole,
  CalendarDays,
  Info,
} from "lucide-react";

const misconductCategories = [
  "Fraud or suspected scam",
  "Harassment or threatening behavior",
  "Discrimination",
  "Misleading property information",
  "Request for suspicious or unauthorized payments",
  "Inappropriate or unprofessional conduct",
  "Property ownership or agent impersonation",
  "Breach of agreement",
  "Privacy violation",
  "Other misconduct",
];

const initialForm = {
  reportedRole: "Agent",
  reportedName: "",
  propertyTitle: "",
  propertyLocation: "",
  category: "",
  incidentDate: "",
  description: "",
  contactPreference: "email",
  additionalInformation: "",
  acknowledge: false,
};

export default function ReportMisconductPage() {
  const [form, setForm] = useState(initialForm);
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [reference, setReference] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  const updateForm = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  };

  const handleFiles = (event) => {
    const selected = Array.from(event.target.files || []);
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "application/pdf",
    ];

    const validFiles = selected.filter(
      (file) =>
        allowedTypes.includes(file.type) &&
        file.size <= 5 * 1024 * 1024
    );

    if (validFiles.length !== selected.length) {
      setErrors((current) => ({
        ...current,
        files: "Use JPG, PNG, WebP, or PDF files up to 5 MB each.",
      }));
    } else {
      setErrors((current) => ({ ...current, files: "" }));
    }

    setFiles((current) =>
      [...current, ...validFiles].slice(0, 5)
    );

    event.target.value = "";
  };

  const removeFile = (index) => {
    setFiles((current) => current.filter((_, i) => i !== index));
  };

  const validateForm = () => {
    const nextErrors = {};

    if (!form.reportedName.trim()) {
      nextErrors.reportedName = "Enter the name of the person being reported.";
    }

    if (!form.category) {
      nextErrors.category = "Select a misconduct category.";
    }

    if (form.description.trim().length < 30) {
      nextErrors.description =
        "Please provide at least 30 characters describing the incident.";
    }

    if (!form.acknowledge) {
      nextErrors.acknowledge =
        "Please confirm that the information is accurate to the best of your knowledge.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!validateForm()) return;

    // Demo only: connect to your reporting API before production.
    setSubmitting(true);

    try {
      const reportReference = `TP-${Date.now()
        .toString()
        .slice(-8)}`;

      setReference(reportReference);
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#034361] focus:ring-2 focus:ring-[#034361]/10 dark:border-white/10 dark:bg-[#0b1727] dark:text-white";

  const labelClass =
    "mb-2 block text-base font-semibold text-gray-800 dark:text-gray-200";

  if (submitted) {
    return (
      <main className="min-h-screen bg-gray-50 px-4 py-10 dark:bg-[#0b1422] sm:px-6 lg:py-16">
        <div className="mx-auto max-w-2xl rounded-3xl border border-gray-200 bg-white p-6 text-center shadow-sm dark:border-white/10 dark:bg-[#102033] sm:p-10">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300">
            <CheckCircle2 size={40} />
          </div>

          <h1 className="mt-6 text-2xl font-black text-gray-900 dark:text-white sm:text-3xl">
            Report prepared successfully
          </h1>

          <p className="mt-3 text-base leading-7 text-gray-600 dark:text-gray-300">
            Your report has been prepared in this demo. Connect the reporting
            API to submit it securely to the TALPLACE moderation team.
          </p>

          <div className="mt-7 rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-white/10 dark:bg-[#0b1727]">
            <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
              Demo reference number
            </p>
            <p className="mt-2 text-2xl font-black tracking-wider text-[#034361] dark:text-[#D4AF37]">
              {reference}
            </p>
            <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
              This reference is generated locally and is not yet registered
              with TALPLACE.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setForm(initialForm);
              setFiles([]);
              setErrors({});
              setSubmitted(false);
              setReference("");
            }}
            className="mt-7 inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-6 py-3.5 text-base font-bold text-white transition hover:bg-[#02344b]"
          >
            Submit another report
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-6 dark:bg-[#0b1422] sm:px-6 sm:py-10">
      <div className="mx-auto px-22">
        {/* Header */}
        <div className="mb-8">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400">
            <ShieldAlert size={30} />
          </div>

          <p className="mb-2 text-sm font-bold uppercase tracking-widest text-[#034361] dark:text-[#D4AF37]">
            TALPLACE Trust & Safety
          </p>

          <h1 className="text-3xl font-black tracking-tight text-gray-900 dark:text-white sm:text-4xl">
            Report misconduct
          </h1>

          <p className="mt-3 max-w-2xl text-base leading-7 text-gray-600 dark:text-gray-300">
            Report inappropriate conduct, suspicious activity, or other
            concerns involving a property agent or property owner. Please
            provide accurate details so our team can review your report.
          </p>
        </div>

        {/* Safety notice */}
        <div className="mb-7 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-950/20 sm:p-5">
          <AlertTriangle
            size={22}
            className="mt-0.5 shrink-0 text-amber-700 dark:text-amber-400"
          />
          <div>
            <h2 className="text-base font-bold text-amber-900 dark:text-amber-300">
              Before you submit
            </h2>
            <p className="mt-1 text-sm leading-6 text-amber-800 dark:text-amber-200">
              Provide factual details and any evidence you can safely share.
              Please do not submit passwords, banking PINs, or unrelated
              sensitive information. If you are in immediate danger, contact
              the appropriate local emergency services.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {/* Person being reported */}
          <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102033] sm:p-7">
            <div className="mb-6 flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#034361]/10 text-[#034361] dark:text-[#D4AF37]">
                <UserRound size={23} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  Who are you reporting?
                </h2>
                <p className="mt-1 text-sm leading-6 text-gray-500 dark:text-gray-400">
                  Tell us who was involved in the incident.
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Person's role *</label>
                <div className="relative">
                  <select
                    value={form.reportedRole}
                    onChange={(event) =>
                      updateForm("reportedRole", event.target.value)
                    }
                    className={`${inputClass} appearance-none pr-10`}
                  >
                    <option value="Agent">Property Agent</option>
                    <option value="Property Owner">Property Owner</option>
                  </select>
                  <ChevronDown
                    size={18}
                    className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                </div>
              </div>

              <div>
                <label className={labelClass} htmlFor="reportedName">
                  Name of person *
                </label>
                <input
                  id="reportedName"
                  value={form.reportedName}
                  onChange={(event) =>
                    updateForm("reportedName", event.target.value)
                  }
                  placeholder="Enter agent or owner's name"
                  className={inputClass}
                  aria-invalid={!!errors.reportedName}
                />
                {errors.reportedName && (
                  <p className="mt-2 text-sm text-red-600">
                    {errors.reportedName}
                  </p>
                )}
              </div>

              <div>
                <label className={labelClass} htmlFor="propertyTitle">
                  Property or listing (optional)
                </label>
                <div className="relative">
                  <Building2
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    id="propertyTitle"
                    value={form.propertyTitle}
                    onChange={(event) =>
                      updateForm("propertyTitle", event.target.value)
                    }
                    placeholder="Property title or listing ID"
                    className={`${inputClass} pl-10`}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass} htmlFor="propertyLocation">
                  Property location (optional)
                </label>
                <input
                  id="propertyLocation"
                  value={form.propertyLocation}
                  onChange={(event) =>
                    updateForm("propertyLocation", event.target.value)
                  }
                  placeholder="Area, city, or state"
                  className={inputClass}
                />
              </div>
            </div>
          </section>

          {/* Incident details */}
          <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102033] sm:p-7">
            <div className="mb-6 flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 dark:bg-red-950/30 dark:text-red-400">
                <FileText size={23} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  Incident details
                </h2>
                <p className="mt-1 text-sm leading-6 text-gray-500 dark:text-gray-400">
                  Explain what happened and when it occurred.
                </p>
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <label className={labelClass} htmlFor="category">
                  Type of misconduct *
                </label>
                <div className="relative">
                  <select
                    id="category"
                    value={form.category}
                    onChange={(event) =>
                      updateForm("category", event.target.value)
                    }
                    className={`${inputClass} appearance-none pr-10`}
                    aria-invalid={!!errors.category}
                  >
                    <option value="">Select a reason for your report</option>
                    {misconductCategories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    size={18}
                    className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                </div>
                {errors.category && (
                  <p className="mt-2 text-sm text-red-600">
                    {errors.category}
                  </p>
                )}
              </div>

              <div>
                <label className={labelClass} htmlFor="incidentDate">
                  Date of incident (optional)
                </label>
                <div className="relative">
                  <CalendarDays
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    id="incidentDate"
                    type="date"
                    value={form.incidentDate}
                    max={new Date().toISOString().split("T")[0]}
                    onChange={(event) =>
                      updateForm("incidentDate", event.target.value)
                    }
                    className={`${inputClass} pl-10`}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass} htmlFor="description">
                  Describe what happened *
                </label>
                <textarea
                  id="description"
                  rows={6}
                  maxLength={5000}
                  value={form.description}
                  onChange={(event) =>
                    updateForm("description", event.target.value)
                  }
                  placeholder="Describe the incident, what was said or done, when it happened, and any relevant details..."
                  className={`${inputClass} resize-y leading-7`}
                  aria-invalid={!!errors.description}
                />
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  {errors.description ? (
                    <p className="text-sm text-red-600">
                      {errors.description}
                    </p>
                  ) : (
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Please be specific and factual.
                    </p>
                  )}
                  <p className="text-sm text-gray-400">
                    {form.description.length}/5000
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Evidence upload */}
          <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102033] sm:p-7">
            <div className="mb-5 flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-950/30 dark:text-purple-400">
                <Upload size={23} />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  Supporting evidence
                </h2>
                <p className="mt-1 text-sm leading-6 text-gray-500 dark:text-gray-400">
                  Attach screenshots, documents, or other relevant evidence.
                  This step is optional.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-300 px-4 py-8 text-center transition hover:border-[#034361] hover:bg-gray-50 dark:border-white/15 dark:hover:bg-white/5"
            >
              <Upload size={28} className="mb-3 text-gray-400" />
              <p className="text-base font-semibold text-gray-800 dark:text-gray-100">
                Click to upload supporting files
              </p>
              <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
                JPG, PNG, WebP or PDF · Maximum 5 MB per file · Up to 5 files
              </p>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf"
              multiple
              onChange={handleFiles}
              className="hidden"
            />

            {errors.files && (
              <p className="mt-3 text-sm text-red-600">{errors.files}</p>
            )}

            {files.length > 0 && (
              <div className="mt-4 space-y-3">
                {files.map((file, index) => (
                  <div
                    key={`${file.name}-${index}`}
                    className="flex items-center gap-3 rounded-xl border border-gray-200 p-3 dark:border-white/10"
                  >
                    <FileText
                      size={21}
                      className="shrink-0 text-[#034361] dark:text-[#D4AF37]"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-gray-800 dark:text-gray-200">
                        {file.name}
                      </p>
                      <p className="mt-1 text-sm text-gray-500">
                        {(file.size / 1024).toFixed(0)} KB
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFile(index)}
                      aria-label={`Remove ${file.name}`}
                      className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                    >
                      <X size={18} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Contact and confirmation */}
          <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#102033] sm:p-7">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              Follow-up preferences
            </h2>
            <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
              Choose how you would prefer to receive updates. Your account
              contact details should be taken from your profile after
              authentication is connected.
            </p>

            <div className="mt-5 space-y-3">
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 p-4 dark:border-white/10">
                <input
                  type="radio"
                  name="contactPreference"
                  value="email"
                  checked={form.contactPreference === "email"}
                  onChange={(event) =>
                    updateForm("contactPreference", event.target.value)
                  }
                  className="mt-1 accent-[#034361]"
                />
                <span>
                  <span className="block text-base font-semibold text-gray-800 dark:text-gray-100">
                    Email updates
                  </span>
                  <span className="mt-1 block text-sm leading-6 text-gray-500 dark:text-gray-400">
                    Receive report updates at your registered email address.
                  </span>
                </span>
              </label>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 p-4 dark:border-white/10">
                <input
                  type="radio"
                  name="contactPreference"
                  value="dashboard"
                  checked={form.contactPreference === "dashboard"}
                  onChange={(event) =>
                    updateForm("contactPreference", event.target.value)
                  }
                  className="mt-1 accent-[#034361]"
                />
                <span>
                  <span className="block text-base font-semibold text-gray-800 dark:text-gray-100">
                    Dashboard updates
                  </span>
                  <span className="mt-1 block text-sm leading-6 text-gray-500 dark:text-gray-400">
                    Check progress through your TALPLACE account.
                  </span>
                </span>
              </label>
            </div>

            <div className="mt-6 rounded-xl bg-gray-50 p-4 dark:bg-[#0b1727]">
              <div className="flex items-start gap-3">
                <LockKeyhole
                  size={20}
                  className="mt-0.5 shrink-0 text-[#034361] dark:text-[#D4AF37]"
                />
                <p className="text-sm leading-6 text-gray-600 dark:text-gray-300">
                  Report information should only be accessible to authorized
                  moderation staff and others who need it to investigate.
                  Please avoid sharing unnecessary personal information.
                </p>
              </div>
            </div>

            <label className="mt-6 flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={form.acknowledge}
                onChange={(event) =>
                  updateForm("acknowledge", event.target.checked)
                }
                className="mt-1 h-4 w-4 shrink-0 accent-[#034361]"
              />
              <span className="text-sm leading-6 text-gray-700 dark:text-gray-300">
                I confirm that the information provided is accurate to the
                best of my knowledge. I understand that submitting a report
                does not automatically establish misconduct. *
              </span>
            </label>
            {errors.acknowledge && (
              <p className="mt-2 text-sm text-red-600">
                {errors.acknowledge}
              </p>
            )}
          </section>

          {/* Actions */}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
              <Info size={17} className="mt-1 shrink-0" />
              Fields marked with * are required.
            </p>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#034361] px-7 py-3.5 text-base font-bold text-white transition hover:bg-[#02344b] disabled:opacity-60"
            >
              {submitting ? "Submitting..." : "Submit Report"}
              <ArrowRight size={19} />
            </button>
          </div>
        </form>

        <div className="mt-8 flex items-center justify-center gap-2 text-center text-sm text-gray-500 dark:text-gray-400">
          <ShieldAlert size={17} />
          TALPLACE Trust & Safety
        </div>
      </div>
    </main>
  );
}
