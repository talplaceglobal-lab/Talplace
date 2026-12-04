
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  CheckCircle2,
  ChevronDown,
  FileCheck2,
  FileText,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Upload,
  UserRound,
  BriefcaseBusiness,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
];

const faqs = [
  {
    question: "Who can become a TalPlace agent?",
    answer:
      "Real estate agents, property consultants, brokers and legitimate real estate businesses can apply to become TalPlace agents.",
  },
  {
    question: "Why do I need to submit identification?",
    answer:
      "Identity verification helps TalPlace confirm that agents are legitimate professionals and helps protect property seekers from fraudulent accounts.",
  },
  {
    question: "Will I become an agent immediately after submitting?",
    answer:
      "No. Every application is reviewed first. Your agent profile will only be activated after your information and identity document have been reviewed and approved.",
  },
  {
    question: "What happens after I am approved?",
    answer:
      "Once approved, your TalPlace agent profile will be activated and you will be able to complete your profile, upload properties and receive enquiries from property seekers.",
  },
];

export default function BecomeAgentPage() {
  const [submitted, setSubmitted] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);
  const [idPreview, setIdPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [applicationReference, setApplicationReference] = useState("");

  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    agency: "",
    location: "",
    experience: "",
    specialty: "",
    bio: "",
    idType: "",
    idNumber: "",
    idDocument: null,
    agree: false,
  });

  useEffect(() => {
    return () => {
      if (idPreview) URL.revokeObjectURL(idPreview);
    };
  }, [idPreview]);

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (submitError) setSubmitError("");
  };

  const handleDocumentChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSubmitError("");

    if (!ALLOWED_TYPES.includes(file.type)) {
      setSubmitError("Upload a PDF, JPG or PNG identification document.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setSubmitError("Your identification document must not exceed 5 MB.");
      e.target.value = "";
      return;
    }

    setFormData((prev) => ({ ...prev, idDocument: file }));

    setIdPreview((previous) => {
      if (previous) URL.revokeObjectURL(previous);
      return file.type.startsWith("image/")
        ? URL.createObjectURL(file)
        : null;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitError("");

    if (!formData.idDocument) {
      setSubmitError("Please upload your identification document.");
      return;
    }

    if (!formData.agree) {
      setSubmitError("Please confirm the declaration before submitting.");
      return;
    }

    const payload = new FormData();

    payload.append("fullName", formData.fullName.trim());
    payload.append("email", formData.email.trim());
    payload.append("phone", formData.phone.trim());
    payload.append("agency", formData.agency.trim());
    payload.append("location", formData.location.trim());
    payload.append("experience", formData.experience);
    payload.append("specialty", formData.specialty);
    payload.append("bio", formData.bio.trim());
    payload.append("idType", formData.idType);
    payload.append("idNumber", formData.idNumber.trim());
    payload.append("idDocument", formData.idDocument);
    payload.append("agree", String(formData.agree));

    setSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/api/agent-applications`, {
        method: "POST",
        credentials: "include",
        body: payload,
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        throw new Error(
          result.message ||
          "We could not submit your application. Please try again."
        );
      }

      setApplicationReference(
        result.application?.id
          ? String(result.application.id)
          : ""
      );

      setSubmitted(true);
    } catch (error) {
      setSubmitError(
        error.message ||
        "Unable to connect to the server. Please check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F8FAFB] text-gray-900 transition-colors dark:bg-[#071321] dark:text-gray-100">
      <section className="relative hidden md:block overflow-hidden bg-[#034361]">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full border border-[#C9A227]/20" />

        <div className="relative w-full px-6 py-14 sm:px-8 lg:px-12">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15"
          >
            <ArrowLeft size={17} />
            Back to Home
          </Link>

          <div className="mx-auto max-w-4xl py-16 text-center lg:py-20">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-[#C9A227]/30 bg-[#C9A227]/10 px-4 py-2 text-sm font-semibold text-[#E4C45A]">
              <BadgeCheck size={17} />
              TalPlace Agent Verification
            </div>

            <h1 className="mt-6 text-4xl font-bold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              Become a verified
              <span className="text-[#C9A227]"> TalPlace agent.</span>
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-blue-100 sm:text-lg">
              Submit your professional information and valid identification.
              Our team will review your application before your agent profile
              is activated.
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-4 text-sm text-blue-100">
              <VerificationBadge text="Identity verification" />
              <VerificationBadge text="Admin review" />
              <VerificationBadge text="Verified profile" />
            </div>
          </div>
        </div>
      </section>

      <section className="hidden border-b border-gray-200 bg-white dark:border-white/10 dark:bg-[#0b1929] lg:block">
        <div className="mx-auto max-w-6xl px-6 py-12 sm:px-8 lg:px-12">
          <div className="grid gap-6 md:grid-cols-3">
            <ProcessStep number="01" title="Submit application" description="Provide your personal and professional information." />
            <ProcessStep number="02" title="Verify your identity" description="Upload a valid government-issued identification document." />
            <ProcessStep number="03" title="Get approved" description="Our team reviews your application before activating your profile." />
          </div>
        </div>
      </section>

      <section id="application" className="bg-[#F8FAFB] dark:bg-[#071321]">
        <div className="mx-auto w-full px-2 py-14 sm:px-8 lg:px-12 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:items-start">
            <div className="lg:sticky lg:top-8">
              <span className="text-sm font-bold uppercase tracking-[0.15em] text-[#A88416]">
                Agent application
              </span>

              <h2 className="mt-3 text-3xl font-bold leading-tight text-[#034361] dark:text-gray-100 sm:text-4xl">
                Tell us about yourself
              </h2>

              <p className="mt-4 leading-7 text-gray-500 dark:text-gray-400">
                Your application will be reviewed by the TalPlace team before
                you can operate as an agent on the platform.
              </p>

              <div className="mt-8 hidden md:block rounded-2xl border border-[#E8D99B] bg-[#FBF7E8] p-5 dark:border-[#5b4d22] dark:bg-[#282715]">
                <div className="flex gap-3">
                  <ShieldCheck size={22} className="mt-0.5 shrink-0 text-[#A88416]" />
                  <div>
                    <h3 className="font-bold text-[#034361] dark:text-gray-100">
                      Verification is required
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-gray-600 dark:text-gray-300">
                      Your application must include valid identification before
                      it can be reviewed.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 hidden space-y-4 lg:block">
                <InfoPoint icon={<FileCheck2 size={19} />} title="Valid identification" description="Your submitted ID must be clear and readable." />
                <InfoPoint icon={<ShieldCheck size={19} />} title="Manual review" description="Our team verifies the information before approval." />
                <InfoPoint icon={<BadgeCheck size={19} />} title="Verified profile" description="Approved agents receive a verified TalPlace profile." />
              </div>
            </div>

            <div className="rounded-3xl border border-gray-200 bg-white p-1.5 shadow-sm dark:border-white/10 dark:bg-[#102033] sm:p-8 lg:p-10">
              {submitted ? (
                <ApplicationSubmitted reference={applicationReference} />
              ) : (
                <form onSubmit={handleSubmit}>
                  <div className="border-b border-gray-100 pb-7 dark:border-white/10">
                    <p className="text-xs font-bold uppercase tracking-[0.15em] text-[#A88416]">
                      Agent registration
                    </p>
                    <h3 className="mt-2 text-2xl font-bold text-[#034361] dark:text-gray-100">
                      Complete your application
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-gray-500 dark:text-gray-400">
                      Please provide accurate information. Your application
                      will be reviewed before your account is approved.
                    </p>
                  </div>

                  <div className="pt-8">
                    <h4 className="text-sm font-bold uppercase tracking-[0.12em] text-[#034361] dark:text-gray-100">
                      Personal information
                    </h4>

                    <div className="mt-5 grid gap-5 sm:grid-cols-2">
                      <InputField label="Full name" required icon={<UserRound size={17} />} placeholder="Enter your full name" value={formData.fullName} onChange={(e) => updateField("fullName", e.target.value)} />
                      <InputField label="Email address" required type="email" icon={<Mail size={17} />} placeholder="you@example.com" value={formData.email} onChange={(e) => updateField("email", e.target.value)} />
                      <InputField label="Phone number" required type="tel" icon={<Phone size={17} />} placeholder="+234 800 000 0000" value={formData.phone} onChange={(e) => updateField("phone", e.target.value)} />
                      <InputField label="Primary location" required icon={<MapPin size={17} />} placeholder="e.g. Lekki, Lagos" value={formData.location} onChange={(e) => updateField("location", e.target.value)} />
                    </div>
                  </div>

                  <div className="mt-9 border-t border-gray-100 pt-8 dark:border-white/10">
                    <h4 className="text-sm font-bold uppercase tracking-[0.12em] text-[#034361] dark:text-gray-100">
                      Professional information
                    </h4>

                    <div className="mt-5 grid gap-5 sm:grid-cols-2">
                      <InputField label="Agency / company" icon={<Building2 size={17} />} placeholder="Your agency name" value={formData.agency} onChange={(e) => updateField("agency", e.target.value)} />
                      <SelectField label="Years of experience" required icon={<BriefcaseBusiness size={17} />} value={formData.experience} onChange={(e) => updateField("experience", e.target.value)} options={["Less than 1 year", "1 - 3 years", "4 - 6 years", "7 - 10 years", "10+ years"]} />
                      <div className="sm:col-span-2">
                        <SelectField label="Primary specialty" required icon={<Building2 size={17} />} value={formData.specialty} onChange={(e) => updateField("specialty", e.target.value)} options={["Residential", "Luxury Homes", "Property Investment", "Rentals", "Land & Development", "Commercial Property"]} />
                      </div>
                    </div>
                  </div>

                  <div className="mt-9 border-t border-gray-100 pt-8 dark:border-white/10">
                    <label className="text-sm font-semibold text-[#034361] dark:text-gray-100">
                      Tell us about your experience <span className="text-red-500">*</span>
                    </label>
                    <div className="relative mt-2">
                      <FileText size={17} className="absolute left-4 top-4 text-gray-400" />
                      <textarea
                        required
                        minLength={20}
                        maxLength={3000}
                        rows={5}
                        value={formData.bio}
                        onChange={(e) => updateField("bio", e.target.value)}
                        placeholder="Tell us about your experience, the areas you cover and the type of properties you specialize in..."
                        className="w-full resize-none rounded-xl border border-gray-200 bg-white py-3.5 pl-11 pr-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#C9A227] focus:ring-2 focus:ring-[#C9A227]/10 dark:border-white/10 dark:bg-[#0b1929] dark:text-gray-100 dark:placeholder:text-gray-500"
                      />
                    </div>
                  </div>

                  <div className="mt-9 rounded-2xl border border-[#C9A227]/40 bg-[#FBF7E8]/60 p-1.5 dark:border-[#5b4d22] dark:bg-[#282715] sm:p-6">
                    <div className="flex gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#C9A227] text-[#034361]">
                        <ShieldCheck size={21} />
                      </div>
                      <div>
                        <h4 className="font-bold text-[#034361] dark:text-gray-100">Identity verification</h4>
                        <p className="mt-1 text-sm leading-6 text-gray-600 dark:text-gray-300">
                          A valid means of identification is required before your application can be reviewed.
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 grid gap-5 sm:grid-cols-2">
                      <SelectField label="Identification type" required icon={<FileCheck2 size={17} />} value={formData.idType} onChange={(e) => updateField("idType", e.target.value)} options={["National ID", "International Passport", "Driver's License", "Voter's Card"]} />
                      <InputField label="Identification number" required icon={<FileText size={17} />} placeholder="Enter your ID number" value={formData.idNumber} onChange={(e) => updateField("idNumber", e.target.value)} />
                    </div>

                    <div className="mt-5">
                      <label className="text-sm font-semibold text-[#034361] dark:text-gray-100">
                        Upload identification document <span className="text-red-500">*</span>
                      </label>

                      <label className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-300 bg-white px-6 py-8 text-center transition hover:border-[#C9A227] hover:bg-[#FFFDF4] dark:border-white/20 dark:bg-[#0b1929]">
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FBF7E8] text-[#A88416] dark:bg-[#282715]">
                          <Upload size={22} />
                        </div>
                        <p className="mt-4 break-all text-sm font-bold text-[#034361] dark:text-gray-100">
                          {formData.idDocument ? formData.idDocument.name : "Upload your identification"}
                        </p>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                          PDF, JPG or PNG · Maximum 5 MB
                        </p>
                        <input
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                          onChange={handleDocumentChange}
                          className="hidden"
                          required
                        />
                      </label>

                      {idPreview && (
                        <div className="mt-4 overflow-hidden rounded-xl border border-gray-200 bg-gray-50 dark:border-white/10 dark:bg-[#0b1929]">
                          <img src={idPreview} alt="Identification preview" className="max-h-64 w-full object-contain" />
                        </div>
                      )}

                      <p className="mt-3 text-xs leading-5 text-gray-500 dark:text-gray-400">
                        Make sure your name, photo and identification number are clearly visible.
                      </p>
                    </div>
                  </div>

                  <div className="mt-7">
                    <label className="flex cursor-pointer items-start gap-3">
                      <input
                        type="checkbox"
                        required
                        checked={formData.agree}
                        onChange={(e) => updateField("agree", e.target.checked)}
                        className="mt-1 h-4 w-4 rounded border-gray-300 text-[#C9A227] focus:ring-[#C9A227]"
                      />
                      <span className="text-xs leading-5 text-gray-500 dark:text-gray-400">
                        I confirm that the information and identification document I have provided are accurate and belong to me. I authorize TalPlace to review this information for agent verification.
                      </span>
                    </label>
                  </div>

                  {submitError && (
                    <div role="alert" className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                      <AlertCircle size={19} className="mt-0.5 shrink-0" />
                      <p>{submitError}</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-[#C9A227] px-6 py-4 text-sm font-bold text-[#034361] shadow-sm transition hover:bg-[#E0BA35] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <LoaderCircle size={18} className="animate-spin" />
                        Submitting application...
                      </>
                    ) : (
                      <>
                        Submit for Verification
                        <ArrowRight size={17} />
                      </>
                    )}
                  </button>

                  <div className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 p-4 dark:bg-[#172536]">
                    <ShieldCheck size={16} className="mt-0.5 shrink-0 text-[#034361] dark:text-gray-200" />
                    <p className="text-xs leading-5 text-gray-500 dark:text-gray-400">
                      Your application will remain pending until a TalPlace administrator reviews and approves it.
                    </p>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white dark:bg-[#0b1929]">
        <div className="mx-auto max-w-4xl px-1.5 py-14 sm:px-8 lg:px-12 lg:py-16">
          <div className="text-center">
            <span className="text-sm font-bold uppercase tracking-[0.15em] text-[#A88416]">FAQ</span>
            <h2 className="mt-3 text-3xl font-bold text-[#034361] dark:text-gray-100">
              Agent verification questions
            </h2>
          </div>

          <div className="mt-9 space-y-3">
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index;
              return (
                <div key={faq.question} className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-white/10 dark:bg-[#102033]">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left"
                  >
                    <span className="text-sm font-bold text-[#034361] dark:text-gray-100 sm:text-base">{faq.question}</span>
                    <ChevronDown size={18} className={`shrink-0 text-gray-400 transition ${isOpen ? "rotate-180 text-[#C9A227]" : ""}`} />
                  </button>
                  {isOpen && (
                    <div className="border-t border-gray-100 px-5 pb-5 pt-4 dark:border-white/10">
                      <p className="text-sm leading-7 text-gray-500 dark:text-gray-400">{faq.answer}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}

function VerificationBadge({ text }) {
  return (
    <div className="flex items-center gap-2">
      <CheckCircle2 size={17} className="text-[#C9A227]" />
      {text}
    </div>
  );
}

function ProcessStep({ number, title, description }) {
  return (
    <div className="flex gap-4 rounded-2xl border border-gray-200 bg-white p-5 dark:border-white/10 dark:bg-[#102033]">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#034361] text-xs font-bold text-white">{number}</div>
      <div>
        <h3 className="font-bold text-[#034361] dark:text-gray-100">{title}</h3>
        <p className="mt-1 text-sm leading-6 text-gray-500 dark:text-gray-400">{description}</p>
      </div>
    </div>
  );
}

function InfoPoint({ icon, title, description }) {
  return (
    <div className="flex gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#034361] shadow-sm dark:bg-[#102033] dark:text-gray-200">{icon}</div>
      <div>
        <h3 className="text-sm font-bold text-[#034361] dark:text-gray-100">{title}</h3>
        <p className="mt-1 text-xs leading-5 text-gray-500 dark:text-gray-400">{description}</p>
      </div>
    </div>
  );
}

function InputField({
  label,
  required = false,
  icon,
  type = "text",
  placeholder,
  value,
  onChange,
}) {
  return (
    <div>
      <label className="text-sm font-semibold text-[#034361] dark:text-gray-100">
        {label}{required && <span className="ml-1 text-red-500">*</span>}
      </label>
      <div className="relative mt-2">
        <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">{icon}</div>
        <input
          required={required}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="h-12 w-full rounded-xl border border-gray-200 bg-white pl-11 pr-4 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#C9A227] focus:ring-2 focus:ring-[#C9A227]/10 dark:border-white/10 dark:bg-[#0b1929] dark:text-gray-100 dark:placeholder:text-gray-500"
        />
      </div>
    </div>
  );
}

function SelectField({ label, required = false, icon, value, onChange, options }) {
  return (
    <div>
      <label className="text-sm font-semibold text-[#034361] dark:text-gray-100">
        {label}{required && <span className="ml-1 text-red-500">*</span>}
      </label>
      <div className="relative mt-2">
        <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">{icon}</div>
        <select
          required={required}
          value={value}
          onChange={onChange}
          className="h-12 w-full appearance-none rounded-xl border border-gray-200 bg-white pl-11 pr-10 text-sm text-gray-900 outline-none transition focus:border-[#C9A227] focus:ring-2 focus:ring-[#C9A227]/10 dark:border-white/10 dark:bg-[#0b1929] dark:text-gray-100"
        >
          <option value="">Select an option</option>
          {options.map((option) => <option key={option} value={option}>{option}</option>)}
        </select>
        <ChevronDown size={17} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" />
      </div>
    </div>
  );
}

function ApplicationSubmitted({ reference }) {
  return (
    <div className="flex min-h-[520px] flex-col items-center justify-center text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#FBF7E8] text-[#A88416] dark:bg-[#282715]">
        <ShieldCheck size={40} />
      </div>

      <span className="mt-6 rounded-full bg-amber-50 px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[#A88416] dark:bg-amber-950/40 dark:text-amber-300">
        Pending verification
      </span>

      <h3 className="mt-5 text-3xl font-bold text-[#034361] dark:text-gray-100">
        Application submitted successfully
      </h3>

      <p className="mt-4 max-w-lg text-sm leading-7 text-gray-500 dark:text-gray-400">
        Thank you for applying to become a TalPlace agent. Your application
        has been received and is awaiting review.
      </p>

      {reference && (
        <div className="mt-5 rounded-xl border border-[#E8D99B] bg-[#FBF7E8] px-5 py-3 dark:border-[#5b4d22] dark:bg-[#282715]">
          <p className="text-xs font-semibold text-gray-600 dark:text-gray-300">Application reference</p>
          <p className="mt-1 font-bold text-[#034361] dark:text-[#E4C45A]">TP-AG-{reference}</p>
        </div>
      )}

      <div className="mt-7 w-full max-w-lg rounded-2xl border border-gray-200 bg-gray-50 p-5 text-left dark:border-white/10 dark:bg-[#172536]">
        <div className="flex gap-3">
          <FileCheck2 size={20} className="mt-0.5 shrink-0 text-[#034361] dark:text-gray-200" />
          <div>
            <p className="font-bold text-[#034361] dark:text-gray-100">What happens next?</p>
            <p className="mt-1 text-sm leading-6 text-gray-500 dark:text-gray-400">
              A TalPlace administrator will review your information and verify
              your identity. Your agent profile will only be activated after approval.
            </p>
          </div>
        </div>
      </div>

      <Link href="/" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#034361] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#075676]">
        <ArrowLeft size={17} />
        Back to TalPlace
      </Link>
    </div>
  );
}
